import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, EventProcessingStatus, FakeGuardianLinkLookupAdapter, InstructorGender, MembershipKind, PayoutRateType, PriorityClass, QualificationVerificationStatus, SchoolRole, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, ExponentialRateLimiter, FederatedSearchService, IdempotencyService, InMemoryAuditLogService, InstructorError, InstructorSearchProvider, InstructorService, PayoutAgreementService, RolesService, SeparationOfDutiesError, SeparationOfDutiesService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE7_UI_PAGES } from '@driveflow/web';
describe('Phase 7: Instructors, Qualifications, Shifts, Urgent Sick Call, Handover & Payout Agreements', () => {
    it('7.1-7.6 Availability contract, qualification gating, urgent sick call, handover, search & SoD-enforced payout agreements', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), new IdempotencyService(), audit);
        const sessions = new SessionService('jwt-sec-7', audit);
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
        // Second admin for SoD payout approval
        phase2Store.memberships.set('mem-a-admin-2', {
            id: 'mem-a-admin-2',
            userId: 'user-a-admin-2',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin-2',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        let instSvc;
        const authz = new AuthorizationService(phase2Store, { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) }, new FakeGuardianLinkLookupAdapter(), audit);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const sod = new SeparationOfDutiesService(phase2Store, authz, audit);
        const payoutSvc = new PayoutAgreementService(authz, sod, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const admin2Ctx = {
            ...adminCtx,
            actor: { userId: 'user-a-admin-2', isSystem: false, schoolRole: SchoolRole.SCHOOL_ADMIN },
        };
        const branch1 = fixtures.branches.schoolABranch1.id;
        // 1. Create two instructors linked to Phase 2 users
        const inst1 = await instSvc.createInstructor(adminCtx, {
            userId: 'usr-inst-1',
            employeeId: 'EMP-001',
            fullName: 'Lakshmi Devi',
            branchIds: [branch1],
            joiningDate: '2026-01-01',
            gender: InstructorGender.WOMAN,
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            transmissionsTaught: [TransmissionType.MANUAL, TransmissionType.AUTOMATIC],
            languagesSpoken: ['en', 'ml'],
        });
        const inst2 = await instSvc.createInstructor(adminCtx, {
            userId: 'usr-inst-2',
            employeeId: 'EMP-002',
            fullName: 'Rahul Sharma',
            branchIds: [branch1],
            joiningDate: '2026-01-01',
            gender: InstructorGender.MAN,
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            transmissionsTaught: [TransmissionType.MANUAL],
        });
        // 2. Mandatory qualification unverified -> ineligible; once verified -> eligible
        const q1 = await instSvc.addQualification(adminCtx, {
            instructorId: inst1.id,
            name: 'Driving Instructor Licence',
            certificateNumber: 'DIL-101',
            issuingAuthority: 'RTO',
            issueDate: '2025-01-01',
            expiryDate: '2028-01-01',
            isMandatory: true,
        });
        assert.equal(instSvc.getAvailabilityForBooking(fixtures.schools.schoolA.id, inst1.id)?.qualificationEligible, false);
        await instSvc.verifyQualification(adminCtx, inst1.id, q1.id, QualificationVerificationStatus.VERIFIED);
        assert.equal(instSvc.getAvailabilityForBooking(fixtures.schools.schoolA.id, inst1.id)?.qualificationEligible, true);
        // 3. Multi-shift & overlap rejection
        await instSvc.addShift(adminCtx, {
            branchId: branch1,
            instructorId: inst1.id,
            dayOfWeek: 1,
            startTime: '06:00',
            endTime: '12:00',
            effectiveFrom: '2026-01-01',
        });
        await assert.rejects(() => instSvc.addShift(adminCtx, {
            branchId: branch1,
            instructorId: inst1.id,
            dayOfWeek: 1,
            startTime: '11:00',
            endTime: '14:00',
            effectiveFrom: '2026-01-01',
        }), InstructorError);
        // 4. Urgent same-day sick call immediately emits CRITICAL event
        await instSvc.markUrgentSameDayUnavailable(adminCtx, {
            instructorId: inst1.id,
            date: '2026-03-10',
            reason: '7 AM fever sick call',
        });
        const urgentEvents = outbox
            .listByStatus(EventProcessingStatus.PENDING)
            .filter((e) => e.eventType === 'INSTRUCTOR_UNAVAILABLE_URGENT');
        assert.equal(urgentEvents.length, 1);
        assert.equal(urgentEvents[0].priority, PriorityClass.CRITICAL);
        // 5. Primary assignment & handover
        await instSvc.assignPrimaryInstructor(adminCtx, {
            studentId: 'stu-1',
            instructorId: inst1.id,
            startDate: '2026-02-01',
        });
        assert.deepEqual(await instSvc.getAssignedStudentIds({ schoolId: fixtures.schools.schoolA.id, instructorUserId: 'usr-inst-1' }), ['stu-1']);
        await instSvc.completeHandover(adminCtx, {
            studentId: 'stu-1',
            previousInstructorId: inst1.id,
            newInstructorId: inst2.id,
            effectiveAt: '2026-03-10',
            reason: 'Urgent sick call reassignment',
        });
        assert.deepEqual(await instSvc.getAssignedStudentIds({ schoolId: fixtures.schools.schoolA.id, instructorUserId: 'usr-inst-2' }), ['stu-1']);
        // 6. Payout agreement versioning & SoD approval
        const pav1 = await payoutSvc.publishAgreementVersion(adminCtx, {
            instructorId: inst1.id,
            effectiveFrom: '2026-01-01',
            rateRules: [
                {
                    rateType: PayoutRateType.PER_PRACTICAL_LESSON,
                    amount: '250.00',
                    currency: 'INR',
                    overtimeMultiplier: '1.50',
                    weekendMultiplier: null,
                },
            ],
        });
        // Same admin cannot approve own payout agreement (SoD)
        await assert.rejects(() => payoutSvc.approveAgreementVersion(adminCtx, pav1.agreementId, 1, 'usr-inst-1'), SeparationOfDutiesError);
        const approved = await payoutSvc.approveAgreementVersion(admin2Ctx, pav1.agreementId, 1, 'usr-inst-1');
        assert.equal(approved.approvedBy, 'user-a-admin-2');
        // 7. Search & UI
        const search = new FederatedSearchService(authz, new ExponentialRateLimiter(20, 1000, 10_000));
        search.registerProvider(new InstructorSearchProvider(instSvc));
        const sRes = await search.search(adminCtx, { query: 'Lakshmi' });
        assert.equal(sRes.total, 1);
        assert.equal(PHASE7_UI_PAGES.length, 7);
    });
});
//# sourceMappingURL=instructors-and-payouts.test.js.map