import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BookingStatus, BookingType, BranchRestrictionMode, createMultiSchoolTestFixtures, EntitlementLedgerEntryType, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, FakePractisedVehicleHistoryAdapter, FakeSessionExecutionLookupAdapter, MembershipKind, Provenance, QualificationVerificationStatus, SchoolRole, SystemRoleKey, TransmissionType, VehicleDocStatus, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, RolesService, SchedulerService, SchedulingError, SchedulingService, SchoolSettingsService, SessionOutcomeMatrixService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE9_UI_PAGES } from '@driveflow/web';
describe('Phase 9: Unified Scheduling, Self-Booking, Entitlement Ledger, Waitlists & Disruptions', () => {
    it('7.1-7.6 Unified 6-type booking, same-car DL test preference, ledger, Phase 20 migration adjustment, waitlist & disruption', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-9', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
        platformStore.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
        const presetsA = roles.seedSchoolPresets(fixtures.schools.schoolA.id);
        phase2Store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        let instSvc;
        const authz = new AuthorizationService(phase2Store, { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) }, new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const fleet = new FleetService(platformStore, authz, settings, new FakeSessionExecutionLookupAdapter(), idempotency, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const practisedHistory = new FakePractisedVehicleHistoryAdapter();
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-9');
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, practisedHistory, scheduler, idempotency, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        // Setup qualified instructor and valid vehicle
        const inst = await instSvc.createInstructor(adminCtx, {
            userId: 'usr-inst-9',
            employeeId: 'EMP-9',
            fullName: 'Anita Roy',
            branchIds: [branch1],
            joiningDate: '2026-01-01',
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            transmissionsTaught: [TransmissionType.MANUAL],
        });
        const qual = await instSvc.addQualification(adminCtx, {
            instructorId: inst.id,
            name: 'DIL',
            certificateNumber: 'DIL-9',
            issuingAuthority: 'RTO',
            issueDate: '2025-01-01',
            expiryDate: '2028-01-01',
            isMandatory: true,
        });
        await instSvc.verifyQualification(adminCtx, inst.id, qual.id, QualificationVerificationStatus.VERIFIED);
        const car = await fleet.createVehicle(adminCtx, {
            branchId: branch1,
            registrationNumber: 'KL-01-9999',
            make: 'Hyundai',
            model: 'i20',
            year: 2025,
            fuelType: 'PETROL',
            seatingCapacity: 4,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
        });
        const doc = await fleet.addVehicleDocument(adminCtx, {
            vehicleId: car.id,
            documentType: 'INSURANCE',
            isMandatory: true,
            expiryDate: '2028-01-01',
            fileId: 'file-9',
        });
        await fleet.verifyVehicleDocument(adminCtx, car.id, doc.id, VehicleDocStatus.VALID);
        // 1. Allocate credits & book practical lesson (reserves 1 credit + snapshots pickup)
        const grant = await ledger.allocateFromSnapshot(adminCtx, {
            studentId: 'stu-9',
            enrollmentId: 'enr-9',
            totalCredits: 10,
            validityDays: 180,
            asOfDate: new Date('2026-01-01T00:00:00.000Z'),
        });
        const b1 = await scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-1',
            branchId: branch1,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-9',
            grantId: grant.id,
            enrollmentId: 'enr-9',
            instructorId: inst.id,
            vehicleId: car.id,
            startAtUtc: '2026-03-01T09:00:00.000Z',
            endAtUtc: '2026-03-01T10:00:00.000Z',
            pickupLocation: { label: 'Home', address: '123 Palm Rd' },
        });
        assert.equal(b1.pickupSnapshot?.address, '123 Palm Rd');
        assert.equal(ledger.getGrant(fixtures.schools.schoolA.id, grant.id)?.remainingCredits, 9);
        // Overlapping booking rejected
        await assert.rejects(() => scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-overlap',
            branchId: branch1,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-other',
            instructorId: inst.id,
            vehicleId: car.id,
            startAtUtc: '2026-03-01T09:30:00.000Z',
            endAtUtc: '2026-03-01T10:30:00.000Z',
        }), SchedulingError);
        // 2. Waitlist + on-time cancellation releases credit & creates waitlist offer
        await scheduling.joinWaitlist(adminCtx, {
            branchId: branch1,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-wait',
            slotStartAtUtc: '2026-03-01T09:00:00.000Z',
            slotEndAtUtc: '2026-03-01T10:00:00.000Z',
        });
        const cancelRes = await scheduling.cancelBooking(adminCtx, {
            bookingId: b1.id,
            nowUtc: new Date('2026-02-28T09:00:00.000Z'), // 24h before -> ON_TIME
        });
        assert.equal(cancelRes.booking.status, BookingStatus.CANCELLED);
        assert.equal(cancelRes.offeredWaitlistEntry?.status, 'OFFERED');
        assert.equal(ledger.getGrant(fixtures.schools.schoolA.id, grant.id)?.remainingCredits, 10);
        // 3. Refresher booking uses purchaseId (no enrollment required)
        const refBkg = await scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-ref-1',
            branchId: branch1,
            bookingType: BookingType.REFRESHER_LESSON,
            studentId: 'stu-ref',
            purchaseId: 'pur-1',
            instructorId: inst.id,
            vehicleId: car.id,
            startAtUtc: '2026-03-02T09:00:00.000Z',
            endAtUtc: '2026-03-02T10:00:00.000Z',
        });
        assert.equal(refBkg.enrollmentId, null);
        // 4. LL online theory test cannot reserve a vehicle; DL test prioritizes practised car
        await assert.rejects(() => scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-ll-err',
            branchId: branch1,
            bookingType: BookingType.DL_TEST_VEHICLE_RESERVATION,
            studentId: 'stu-9',
            officialTestKind: 'LL_THEORY',
            startAtUtc: '2026-03-03T09:00:00.000Z',
            endAtUtc: '2026-03-03T10:00:00.000Z',
        }), SchedulingError);
        practisedHistory.setHistory(fixtures.schools.schoolA.id, 'stu-9', [
            { vehicleId: car.id, completedLessonCount: 15 },
        ]);
        const dlTestBkg = await scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-dl-1',
            branchId: branch1,
            bookingType: BookingType.DL_TEST_VEHICLE_RESERVATION,
            studentId: 'stu-9',
            officialTestId: 'test-dl-1',
            officialTestKind: 'DL_PRACTICAL',
            startAtUtc: '2026-03-04T09:00:00.000Z',
            endAtUtc: '2026-03-04T11:00:00.000Z',
        });
        assert.equal(dlTestBkg.vehicleId, car.id);
        assert.equal(dlTestBkg.isMostPractisedVehicle, true);
        // 5. Disruption flagging on urgent breakdown / sick call
        const disruptions = await scheduling.flagDisruptedBookings(adminCtx, {
            triggerType: 'VEHICLE_BREAKDOWN',
            resourceId: car.id,
            sourceEventId: 'evt-brk-1',
        });
        assert.equal(disruptions.length, 2); // refBkg + dlTestBkg
        assert.equal(scheduling.getBooking(fixtures.schools.schoolA.id, dlTestBkg.id)?.status, BookingStatus.DISRUPTED);
        // 6. Phase 20 migration entitlement adjustment (20 purchased - 7 consumed = 13 remaining)
        const migGrant = await ledger.applyMigrationAdjustment(adminCtx, {
            idempotencyKey: 'mig-batch-1-stu-old',
            migrationBatchId: 'batch-2026-01',
            sourceRef: 'legacy-stu-42',
            studentId: 'stu-old',
            purchasedCredits: 20,
            previouslyConsumedCredits: 7,
            validUntilUtc: '2026-12-31T23:59:59.000Z',
        });
        assert.equal(migGrant.remainingCredits, 13);
        assert.equal(migGrant.provenance, Provenance.IMPORTED);
        const entries = ledger.getLedgerForGrant(fixtures.schools.schoolA.id, migGrant.id);
        assert.equal(entries[0].entryType, EntitlementLedgerEntryType.MIGRATION_ADJUSTMENT);
        assert.equal(PHASE9_UI_PAGES.length, 6);
    });
});
//# sourceMappingURL=scheduling-and-entitlements.test.js.map