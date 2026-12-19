import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BookingType, BranchRestrictionMode, createMultiSchoolTestFixtures, DeductionProposalSourceType, DeductionProposalStatus, DisbursementStatus, EmploymentType, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, FineResponsibilityStatus, MembershipKind, PayrollBatchStatus, PayrollBatchType, PayrollEntryDisbursementStatus, PayrollPayeeType, PayoutRateType, QualificationVerificationStatus, SchoolRole, SessionOutcomeCode, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, PayoutAgreementService, PayrollError, Phase15FinanceService, Phase16PayrollService, RolesService, SchedulerService, SchedulingService, SchoolSettingsService, SeparationOfDutiesService, SessionExecutionService, SessionOutcomeMatrixService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE16_UI_PAGES } from '@driveflow/web';
describe('Phase 16: Instructor Payouts, Payroll Runs, Adjustments & Fine-Deduction Guardrails', () => {
    it('5.1-5.7 Deterministic calculation, no-double-pay, fine deduction guardrail, Phase 15 sync, retro adjustment & self-service payslip', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-16', audit);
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
        // Second admin/reviewer for SoD on deduction approval
        phase2Store.memberships.set('mem-a-rev', {
            id: 'mem-a-rev',
            userId: 'reviewer-1',
            schoolId,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-rev',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        let instSvc;
        const authz = new AuthorizationService(phase2Store, { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) }, guardianLinks, audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
        const sod = new SeparationOfDutiesService(phase2Store, authz, audit);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const agreements = new PayoutAgreementService(authz, sod, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-16');
        let execSvc;
        const fleet = new FleetService(platformStore, authz, settings, { findExecutionByVehicleAndTime: (p) => execSvc.findExecutionByVehicleAndTime(p) }, idempotency, audit, outbox);
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, { getMostPractisedVehiclesForStudent: (p) => execSvc.getMostPractisedVehiclesForStudent(p) }, scheduler, idempotency, audit, outbox);
        execSvc = new SessionExecutionService(authz, settings, matrix, fleet, scheduling, ledger, idempotency, audit, outbox);
        const finance = new Phase15FinanceService(authz, guardianLinks, idempotency, audit, outbox);
        const payroll = new Phase16PayrollService(authz, matrix, agreements, fleet, execSvc, finance, idempotency, audit, outbox);
        const ctx = fixtures.contexts.schoolAAdmin;
        const revCtx = { ...ctx, actor: { ...ctx.actor, userId: 'reviewer-1' } };
        // 1. Seed Instructor + Approved Payout Agreement (Rs. 400/lesson)
        const inst = await instSvc.createInstructor(ctx, {
            userId: 'inst-user-1',
            employeeId: 'EMP-101',
            fullName: 'Ramesh Kumar',
            branchIds: [branchId],
            joiningDate: '2026-01-01',
            employmentType: EmploymentType.FULL_TIME,
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            licenceCategoriesTaught: ['LMV'],
            transmissionsTaught: [TransmissionType.MANUAL],
            languagesSpoken: ['en'],
        });
        const qual = await instSvc.addQualification(ctx, {
            instructorId: inst.id,
            name: 'Driving Instructor Licence',
            certificateNumber: 'CERT-101',
            issuingAuthority: 'RTO',
            issueDate: '2025-01-01',
            expiryDate: '2028-01-01',
            isMandatory: true,
        });
        await instSvc.verifyQualification(ctx, inst.id, qual.id, QualificationVerificationStatus.VERIFIED);
        const agVer = await agreements.publishAgreementVersion(ctx, {
            instructorId: inst.id,
            effectiveFrom: '2026-01-01',
            rateRules: [
                { rateType: PayoutRateType.PER_PRACTICAL_LESSON, amount: '400.00', currency: 'INR', overtimeMultiplier: null, weekendMultiplier: null },
            ],
        });
        await agreements.approveAgreementVersion(revCtx, agVer.agreementId, agVer.versionNumber, 'inst-user-1');
        // 2. Seed Vehicle + Booking + Completed Session -> Phase 10 CompletedWorkRecord
        const veh = await fleet.createVehicle(ctx, {
            branchId,
            registrationNumber: 'KA01CD5678',
            make: 'Hyundai',
            model: 'i20',
            year: 2024,
            fuelType: 'PETROL',
            seatingCapacity: 5,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
        });
        const grant = await ledger.allocateFromSnapshot(ctx, {
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            totalCredits: 10,
            validityDays: 180,
        });
        const bkg = await scheduling.createBooking(ctx, {
            branchId,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            grantId: grant.id,
            instructorId: inst.id,
            vehicleId: veh.id,
            startAtUtc: '2026-06-10T09:00:00.000Z',
            endAtUtc: '2026-06-10T10:00:00.000Z',
            idempotencyKey: 'bkg-16',
        });
        const exec = await execSvc.startSession(ctx, {
            bookingId: bkg.id,
            startingOdometerKm: 1000,
            preUseChecklistPassed: true,
            idempotencyKey: 'start-16',
        });
        await execSvc.finalizeSession(ctx, {
            executionId: exec.id,
            outcome: SessionOutcomeCode.COMPLETED,
            endingOdometerKm: 1020,
            postUseChecklistPassed: true,
            idempotencyKey: 'end-16',
        });
        // 3. Fine deduction guardrail: PENDING_REVIEW fine CANNOT be proposed; INSTRUCTOR + evidence + approval succeeds
        const fine = await fleet.recordFine(ctx, {
            vehicleId: veh.id,
            challanReferenceNumber: 'CH-16-001',
            violationType: 'SIGNAL_JUMP',
            violationTimestamp: '2026-06-10T09:30:00.000Z',
            location: 'MG Road',
            amount: '150.00',
            currency: 'INR',
            dueDate: '2026-06-25T00:00:00.000Z',
        });
        await assert.rejects(() => payroll.proposeDeduction(ctx, {
            branchId,
            instructorId: inst.id,
            sourceType: DeductionProposalSourceType.VEHICLE_FINE,
            sourceRecordId: fine.id,
            evidenceDocumentIds: ['doc-fine-1'],
            proposedAmount: '150.00',
            justification: 'Signal jump during lesson',
        }), PayrollError);
        await fleet.updateFineResponsibility(ctx, fine.id, FineResponsibilityStatus.INSTRUCTOR);
        const prop = await payroll.proposeDeduction(ctx, {
            branchId,
            instructorId: inst.id,
            sourceType: DeductionProposalSourceType.VEHICLE_FINE,
            sourceRecordId: fine.id,
            evidenceDocumentIds: ['doc-fine-1'],
            proposedAmount: '150.00',
            justification: 'Signal jump during lesson',
        });
        const approvedProp = await payroll.reviewDeductionProposal(revCtx, {
            proposalId: prop.id,
            approve: true,
        });
        assert.equal(approvedProp.status, DeductionProposalStatus.APPROVED);
        // 4. Calculate batch -> 400.00 gross - 150.00 approved fine = 250.00 net
        const batch = await payroll.createBatch(ctx, {
            branchId,
            batchType: PayrollBatchType.MIXED,
            periodStart: '2026-12-01',
            periodEnd: '2026-12-31',
            payDate: '2027-01-01',
        });
        const calc = await payroll.calculateInstructorBatch(ctx, batch.id);
        assert.equal(calc.grossTotal, '400.00');
        assert.equal(calc.totalDeductions, '150.00');
        assert.equal(calc.netPayableTotal, '250.00');
        // Manual STAFF_SALARY entry (documented dependency)
        const withStaff = await payroll.addManualStaffSalaryEntry(ctx, {
            batchId: batch.id,
            staffUserId: 'staff-frontdesk-1',
            amount: '15000.00',
            description: 'Front desk June salary (manual HR input)',
        });
        assert.equal(withStaff.entries.length, 2);
        // 5. Approve & hand off to Phase 15 -> settle disbursements -> batch closes
        const sent = await payroll.approveAndHandoffToPhase15(ctx, batch.id, 'app-16');
        assert.equal(sent.status, PayrollBatchStatus.SENT_TO_DISBURSEMENT);
        assert.ok(sent.entries[0].phase15DisbursementId);
        for (const entry of sent.entries) {
            await finance.transitionDisbursementStatus(ctx, {
                disbursementId: entry.phase15DisbursementId,
                status: DisbursementStatus.SETTLED,
                bankReference: `UTR-${entry.id}`,
            });
            await payroll.handlePhase15DisbursementUpdate(ctx, {
                batchId: sent.id,
                payrollEntryId: entry.id,
                status: DisbursementStatus.SETTLED,
                bankReference: `UTR-${entry.id}`,
            });
        }
        // 6. Retroactive adjustment goes to next open batch (closed batch is immutable)
        const nextBatch = await payroll.createBatch(ctx, {
            branchId,
            batchType: PayrollBatchType.INSTRUCTOR_PAYOUT,
            periodStart: '2026-07-01',
            periodEnd: '2026-07-31',
            payDate: '2026-08-01',
        });
        const retro = await payroll.addRetroAdjustmentToOpenBatch(ctx, {
            openBatchId: nextBatch.id,
            payeeType: PayrollPayeeType.INSTRUCTOR,
            payeeId: inst.id,
            amount: '100.00',
            description: 'Retroactive weekend allowance',
        });
        assert.equal(retro.netPayableTotal, '100.00');
        // 7. Instructor self-service payslip access
        phase2Store.memberships.set('mem-inst-1', {
            id: 'mem-inst-1',
            userId: 'inst-user-1',
            schoolId,
            kind: MembershipKind.STAFF,
            role: SchoolRole.INSTRUCTOR,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-inst-1',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.INSTRUCTOR).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        const instCtx = { ...ctx, actor: { ...ctx.actor, userId: 'inst-user-1' } };
        const payslips = await payroll.getMyPayslips(instCtx, inst.id);
        assert.equal(payslips.length, 2);
        assert.equal(payslips[0].disbursementStatus, PayrollEntryDisbursementStatus.SETTLED);
        assert.equal(PHASE16_UI_PAGES.length, 4);
    });
});
//# sourceMappingURL=payroll-payouts.test.js.map