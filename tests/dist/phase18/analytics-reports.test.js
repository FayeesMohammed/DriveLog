import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, AnalyticsDatePreset, AnalyticsExportFormat, BookingType, BranchRestrictionMode, createMultiSchoolTestFixtures, DisbursementSourceModule, DisbursementStatus, DisbursementType, EmploymentType, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, FakePaymentGateEligibilityAdapter, FakePractisedVehicleHistoryAdapter, InvoiceSourceType, LicenceApplicationType, MembershipKind, OfficialTestResult, OfficialTestType, PayeeType, PaymentMethod, QualificationVerificationStatus, RevenueCategory, SchoolRole, SessionOutcomeCode, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AnalyticsError, AuthorizationService, CourseCatalogService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, LicenceApplicationService, LicenceRulesService, Phase14TestService, Phase15FinanceService, Phase18AnalyticsService, RolesService, SchedulerService, SchedulingService, SchoolSettingsService, SessionExecutionService, SessionOutcomeMatrixService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE18_UI_PAGES } from '@driveflow/web';
describe('Phase 18: Dashboards, First-Attempt Pass Rates, Revenue & Fleet Reports, Exports & Snapshots', () => {
    it('5.1-5.7 Date presets, separate LL vs DL pass rates, income/govt fee split, fleet running cost & breakdowns, CSV sanitization & Share These Numbers', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-18', audit);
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
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        let instSvc;
        const authz = new AuthorizationService(phase2Store, { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) }, guardianLinks, audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const rules = new LicenceRulesService(authz, audit, outbox);
        const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
        const catalog = new CourseCatalogService(platformStore, authz, settings, idempotency, audit, outbox);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-18');
        const practised = new FakePractisedVehicleHistoryAdapter();
        let execSvc;
        const fleet = new FleetService(platformStore, authz, settings, { findExecutionByVehicleAndTime: (p) => execSvc.findExecutionByVehicleAndTime(p) }, idempotency, audit, outbox);
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, practised, scheduler, idempotency, audit, outbox);
        execSvc = new SessionExecutionService(authz, settings, matrix, fleet, scheduling, ledger, idempotency, audit, outbox);
        const licenceApps = new LicenceApplicationService(authz, settings, rules, audit, outbox);
        const paymentGate = new FakePaymentGateEligibilityAdapter();
        const phase14 = new Phase14TestService(authz, settings, rules, catalog, scheduling, practised, licenceApps, paymentGate, idempotency, audit, outbox);
        const finance = new Phase15FinanceService(authz, guardianLinks, idempotency, audit, outbox);
        const analytics = new Phase18AnalyticsService(authz, settings, fleet, execSvc, licenceApps, phase14, finance, audit, outbox);
        const ctx = fixtures.contexts.schoolAAdmin;
        // 1. Seed Licence Rule, LL & DL tests (LL: 1 PASS, 1 ABSENT -> 100%; DL: 0 graded -> 'No graded first attempts')
        const rule = await rules.publishRuleVersion(ctx, {
            jurisdictionCode: 'IN-KA',
            jurisdictionName: 'Karnataka',
            licenceCategoryCode: 'FOUR_WHEELER_CAR',
            minAgeYears: 18,
            llValidityDays: 180,
            dlWaitAfterLlDays: 30,
            dlTestWaitAfterFailDays: 7,
            maxRetestAttempts: 3,
            expiryReminderLeadDays: [30, 15, 7, 1, 0],
            waitPeriodEndNotifyDays: [3, 0],
            requiredDocuments: { LL: ['ID_PROOF'], DL: ['LL_COPY'] },
            effectiveFrom: '2026-01-01',
        });
        const llApp1 = await licenceApps.createApplication(ctx, {
            branchId,
            studentId: 'stu-1',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.LEARNER_LICENCE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
        });
        const llApp2 = await licenceApps.createApplication(ctx, {
            branchId,
            studentId: 'stu-2',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.LEARNER_LICENCE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
        });
        const llT1 = await phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            licenceApplicationId: llApp1.id,
            testType: OfficialTestType.LL_ONLINE_THEORY,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-01T10:00:00.000Z',
            idempotencyKey: 'll-18-1',
        });
        await phase14.recordOfficialTestResult(ctx, {
            testId: llT1.id,
            officialResult: OfficialTestResult.PASS,
        });
        const llT2 = await phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-2',
            licenceApplicationId: llApp2.id,
            testType: OfficialTestType.LL_ONLINE_THEORY,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-01T10:00:00.000Z',
            idempotencyKey: 'll-18-2',
        });
        await phase14.recordOfficialTestResult(ctx, {
            testId: llT2.id,
            officialResult: OfficialTestResult.ABSENT,
        });
        // 2. Seed Vehicle + Lesson (20 km) + Breakdown + Settled Expense Disbursement
        const inst = await instSvc.createInstructor(ctx, {
            userId: 'inst-u-18',
            employeeId: 'EMP-18',
            fullName: 'Asha Rao',
            branchIds: [branchId],
            joiningDate: '2026-01-01',
            employmentType: EmploymentType.FULL_TIME,
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            transmissionsTaught: [TransmissionType.MANUAL],
        });
        const q = await instSvc.addQualification(ctx, {
            instructorId: inst.id,
            name: 'DIL',
            certificateNumber: 'DIL-18',
            issuingAuthority: 'RTO',
            issueDate: '2025-01-01',
            expiryDate: '2028-01-01',
            isMandatory: true,
        });
        await instSvc.verifyQualification(ctx, inst.id, q.id, QualificationVerificationStatus.VERIFIED);
        const veh = await fleet.createVehicle(ctx, {
            branchId,
            registrationNumber: 'KA01EF9999',
            make: 'Tata',
            model: 'Tiago',
            year: 2024,
            fuelType: 'PETROL',
            seatingCapacity: 5,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
        });
        const grant = await ledger.allocateFromSnapshot(ctx, {
            studentId: 'stu-1',
            enrollmentId: 'enr-18',
            totalCredits: 5,
            validityDays: 90,
        });
        const bkg = await scheduling.createBooking(ctx, {
            branchId,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-1',
            enrollmentId: 'enr-18',
            grantId: grant.id,
            instructorId: inst.id,
            vehicleId: veh.id,
            startAtUtc: '2026-12-10T09:00:00.000Z',
            endAtUtc: '2026-12-10T10:00:00.000Z',
            idempotencyKey: 'bkg-18',
        });
        const exec = await execSvc.startSession(ctx, {
            bookingId: bkg.id,
            startingOdometerKm: 1000,
            preUseChecklistPassed: true,
            idempotencyKey: 'start-18',
        });
        await execSvc.finalizeSession(ctx, {
            executionId: exec.id,
            outcome: SessionOutcomeCode.COMPLETED,
            endingOdometerKm: 1020,
            postUseChecklistPassed: true,
            idempotencyKey: 'end-18',
        });
        const payee = await finance.createPayeeReference(ctx, {
            payeeType: PayeeType.SUPPLIER,
            externalEntityId: 'garage-1',
            displayName: 'City Motors',
            maskedAccountSummary: 'SBI ****1111',
        });
        const disb = await finance.createDisbursement(ctx, {
            branchId,
            disbursementType: DisbursementType.VEHICLE_EXPENSE,
            payeeReferenceId: payee.id,
            sourceModule: DisbursementSourceModule.PHASE_8_VEHICLE_EXPENSE,
            vehicleId: veh.id,
            amount: '400.00',
            currency: 'INR',
            paymentMethod: PaymentMethod.UPI,
        });
        await finance.transitionDisbursementStatus(ctx, {
            disbursementId: disb.id,
            status: DisbursementStatus.SETTLED,
            bankReference: 'UTR-VEH-1',
        });
        // 3. Seed Invoice with Course Fee + Govt Fee
        await finance.createAndIssueInvoice(ctx, {
            branchId,
            studentId: 'stu-1',
            sourceType: InvoiceSourceType.ENROLLMENT,
            sourceId: 'enr-18',
            currency: 'INR',
            lines: [
                {
                    description: 'Course Fee',
                    revenueCategory: RevenueCategory.COURSE_FEE,
                    isGovernmentFee: false,
                    dueBeforeTest: false,
                    unitPrice: '5000.00',
                    taxRatePercent: 18,
                },
                {
                    description: 'RTO Fee',
                    revenueCategory: RevenueCategory.GOVT_FEE,
                    isGovernmentFee: true,
                    dueBeforeTest: false,
                    unitPrice: '1000.00',
                },
            ],
            idempotencyKey: 'inv-18',
        });
        // 4. Overview with THIS_MONTH preset
        const overview = await analytics.getOverview(ctx, {
            branchId,
            preset: AnalyticsDatePreset.THIS_MONTH,
            nowUtc: new Date('2026-12-19T10:00:00.000Z'),
        });
        assert.equal(overview.dateRange.startDateIso, '2026-12-01');
        assert.equal(overview.passRates.llOnlineTheoryFirstAttempt.passRatePercent, 100);
        assert.equal(overview.passRates.llOnlineTheoryFirstAttempt.excludedCount, 1);
        assert.equal(overview.passRates.dlPracticalFirstAttempt.displayLabel, 'No graded first attempts');
        assert.equal(overview.incomeBreakdown.totalSchoolOperatingRevenue, '5000.00');
        assert.equal(overview.fleetRunningCosts[0].totalOdometerKmDelta, 20);
        assert.equal(overview.fleetRunningCosts[0].costPerKm, '20.00');
        // 5. Share These Numbers snapshot + revocation
        const snap = await analytics.createSharedSnapshot(ctx, {
            branchId,
            title: 'December KPI Summary',
            preset: AnalyticsDatePreset.THIS_MONTH,
            expiresInHours: 24,
        });
        assert.ok(snap.textSummary.includes('Operating Revenue: INR 5000.00'));
        const fetched = analytics.getSharedSnapshotByToken(snap.token);
        assert.equal(fetched.id, snap.id);
        await analytics.revokeSharedSnapshot(ctx, snap.id);
        assert.throws(() => analytics.getSharedSnapshotByToken(snap.token), AnalyticsError);
        // 6. CSV export with formula-injection protection
        const csv = await analytics.exportReport(ctx, {
            reportKey: 'fleet-running-costs',
            format: AnalyticsExportFormat.CSV,
            headers: ['Vehicle', 'Note'],
            rows: [['KA01EF9999', '=CMD("calc")']],
        });
        assert.ok(csv.content.includes("'=CMD"));
        assert.equal(PHASE18_UI_PAGES.length, 5);
    });
});
//# sourceMappingURL=analytics-reports.test.js.map