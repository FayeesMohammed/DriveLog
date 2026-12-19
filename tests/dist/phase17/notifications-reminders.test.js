import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BookingStatus, BookingType, BranchRestrictionMode, createMultiSchoolTestFixtures, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, GuardianLinkFlag, InstructorGenderPreference, MembershipKind, NotificationCategory, NotificationChannel, NotificationDeliveryStatus, NotificationPriority, NotificationReadStatus, Provenance, SchoolRole, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, IdempotencyService, InMemoryAuditLogService, Phase17NotificationService, RolesService, SandboxChannelAdapter, SchoolSettingsService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE17_UI_PAGES } from '@driveflow/web';
describe('Phase 17: Centralized Notifications, Scheduled Reminders, Multi-Channel Adapters & Inbox', () => {
    it('5.1-5.8 Multi-channel adapters, readStatus vs deliveryStatus, 24h cron reminders, post-pass review+pathway, urgent quiet-hours bypass & guardian canReceiveUpdates', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-17', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const schoolId = fixtures.schools.schoolA.id;
        const branchId = fixtures.branches.schoolABranch1.id;
        platformStore.schools.set(schoolId, fixtures.schools.schoolA);
        platformStore.branches.set(branchId, fixtures.branches.schoolABranch1);
        const presetsA = roles.seedSchoolPresets(schoolId);
        phase2Store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        phase2Store.memberships.set('mem-stu-1', {
            id: 'mem-stu-1',
            userId: 'stu-user-1',
            schoolId,
            kind: MembershipKind.STUDENT,
            role: SchoolRole.STUDENT,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-stu-1',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.STUDENT).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), guardianLinks, audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const smsAdapter = new SandboxChannelAdapter(NotificationChannel.SMS, 'twilio-sandbox');
        const waAdapter = new SandboxChannelAdapter(NotificationChannel.WHATSAPP, 'meta-sandbox');
        const notifSvc = new Phase17NotificationService(authz, settings, guardianLinks, audit, outbox, [
            new SandboxChannelAdapter(NotificationChannel.IN_APP, 'in-app'),
            new SandboxChannelAdapter(NotificationChannel.EMAIL, 'ses-sandbox'),
            smsAdapter,
            waAdapter,
        ]);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const stuCtx = { ...adminCtx, actor: { ...adminCtx.actor, userId: 'stu-user-1' } };
        // 1. Guardian without RECEIVE_NOTIFICATIONS is blocked; with RECEIVE_NOTIFICATIONS is delivered
        guardianLinks.setLinks(schoolId, 'parent-1', [
            { studentId: 'stu-1', enabled: true, flags: [GuardianLinkFlag.VIEW_TRAINING] },
        ]);
        const blockedG = await notifSvc.dispatchNotification({
            schoolId,
            branchId,
            recipientUserId: 'parent-1',
            recipientRole: 'GUARDIAN',
            relatedStudentId: 'stu-1',
            eventKey: 'LESSON_REMINDER',
            category: NotificationCategory.LESSONS,
            priority: NotificationPriority.NORMAL,
            title: 'Lesson tomorrow',
            body: 'Reminder',
            channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
            contactAddresses: { [NotificationChannel.SMS]: '+919999900001' },
            idempotencyKey: 'g-blk-1',
        });
        assert.equal(blockedG.blockedByGuardianConsent, true);
        guardianLinks.setLinks(schoolId, 'parent-1', [
            { studentId: 'stu-1', enabled: true, flags: [GuardianLinkFlag.RECEIVE_NOTIFICATIONS] },
        ]);
        const allowedG = await notifSvc.dispatchNotification({
            schoolId,
            branchId,
            recipientUserId: 'parent-1',
            recipientRole: 'GUARDIAN',
            relatedStudentId: 'stu-1',
            eventKey: 'LESSON_REMINDER',
            category: NotificationCategory.LESSONS,
            priority: NotificationPriority.NORMAL,
            title: 'Lesson tomorrow',
            body: 'Reminder',
            channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
            contactAddresses: { [NotificationChannel.SMS]: '+919999900001' },
            idempotencyKey: 'g-ok-1',
        });
        assert.equal(allowedG.blockedByGuardianConsent, false);
        assert.equal(allowedG.deliveries[1].deliveryStatus, NotificationDeliveryStatus.DELIVERED);
        // 2. Post-Pass renders BOTH reviewRequestUrl AND Phase 4 nextCoursePathway
        const postPassNotif = await notifSvc.handlePostPassEvent({
            schoolId,
            branchId,
            studentUserId: 'stu-user-1',
            sourceRecordId: 'olt-1',
            reviewRequestUrl: 'https://g.page/r/driveflow-review',
            offerNextCourseOnPass: true,
            nextCourseNames: ['Highway & Defensive Driving'],
            channels: [NotificationChannel.IN_APP, NotificationChannel.WHATSAPP],
            contactAddresses: { [NotificationChannel.WHATSAPP]: '+919876543210' },
        });
        assert.ok(postPassNotif.body.includes('https://g.page/r/driveflow-review'));
        assert.ok(postPassNotif.body.includes('Highway & Defensive Driving'));
        assert.equal(waAdapter.sentMessages.length, 1);
        // 3. Urgent alert bypasses quiet hours
        const urgent = await notifSvc.dispatchNotification({
            schoolId,
            branchId,
            recipientUserId: adminCtx.actor.userId,
            recipientRole: 'STAFF',
            eventKey: 'SOS_INCIDENT_CREATED',
            category: NotificationCategory.URGENT_SAFETY,
            priority: NotificationPriority.URGENT,
            title: 'SOS EMERGENCY ALERT',
            body: 'Breakdown on highway',
            deepLinkUrl: '/sessions/sos/sos-1',
            channels: [NotificationChannel.IN_APP, NotificationChannel.SMS],
            contactAddresses: { [NotificationChannel.SMS]: '+919800000001' },
            idempotencyKey: 'sos-1',
            isQuietHoursNow: true,
        });
        assert.equal(urgent.deliveries[1].deliveryStatus, NotificationDeliveryStatus.DELIVERED);
        // 4. Separate readStatus vs deliveryStatus + Inbox unread count & markAsRead
        assert.equal(await notifSvc.getUnreadCount(stuCtx), 1);
        await notifSvc.markAsRead(stuCtx, postPassNotif.id);
        assert.equal(await notifSvc.getUnreadCount(stuCtx), 0);
        const inboxAll = await notifSvc.getInbox(stuCtx);
        assert.equal(inboxAll[0].readStatus, NotificationReadStatus.READ);
        // 5. 24h Day-Before Lesson Reminder Runner + cancellation cleanup
        const bookings = [
            {
                id: 'bkg-1',
                schoolId,
                branchId,
                bookingType: BookingType.PRACTICAL_LESSON,
                status: BookingStatus.CONFIRMED,
                studentId: 'stu-user-1',
                enrollmentId: 'enr-1',
                purchaseId: null,
                trialRequestId: null,
                officialTestId: null,
                instructorId: 'inst-1',
                vehicleId: 'veh-1',
                simulatorId: null,
                theoryTopicRef: null,
                startAtUtc: '2026-06-20T09:00:00.000Z',
                endAtUtc: '2026-06-20T10:00:00.000Z',
                pickupSnapshot: null,
                preferredInstructorGender: InstructorGenderPreference.ANY,
                preferredTransmission: TransmissionType.MANUAL,
                isMostPractisedVehicle: false,
                seriesId: null,
                provenance: Provenance.NATIVE,
                migrationBatchId: null,
                createdAt: '2026-06-15T10:00:00.000Z',
                updatedAt: '2026-06-15T10:00:00.000Z',
            },
        ];
        const run1 = await notifSvc.runLessonReminderScheduler(schoolId, bookings, new Date('2026-06-19T10:00:00.000Z'));
        assert.equal(run1.dispatchedCount, 1);
        // Re-run is idempotent
        const run2 = await notifSvc.runLessonReminderScheduler(schoolId, bookings, new Date('2026-06-19T11:00:00.000Z'));
        assert.equal(run2.dispatchedCount, 0);
        assert.equal(PHASE17_UI_PAGES.length, 4);
    });
});
//# sourceMappingURL=notifications-reminders.test.js.map