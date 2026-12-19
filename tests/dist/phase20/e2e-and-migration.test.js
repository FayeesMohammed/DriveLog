import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, AnalyticsDatePreset, BranchRestrictionMode, createMultiSchoolTestFixtures, ExistingLicenceStatus, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, FakePractisedVehicleHistoryAdapter, InvoiceSourceType, LicenceApplicationType, MembershipKind, MigrationBatchStatus, OfficialTestResult, OfficialTestType, PaymentGateMode, PaymentMethod, PostPassTrigger, ProductType, RevenueCategory, SchoolRole, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, CourseCatalogService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, LicenceApplicationService, LicenceRulesService, MigrationError, Phase14TestService, Phase15FinanceService, Phase17NotificationService, Phase18AnalyticsService, Phase20MigrationService, PrivateFileStorageService, RolesService, SchedulerService, SchedulingService, SchoolSettingsService, SessionExecutionService, SessionOutcomeMatrixService, SessionService, StudentProfileService, TenantAuthorizationError, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE20_UI_PAGES } from '@driveflow/web';
describe('Phase 20: Legacy Migration Orchestration, Reconciliation, Rollback & Cross-Phase E2E Integration', () => {
    it('5.1-5.5 Dry-run preview, commit, reconciliation, rollback & re-commit + real Phase 14/15/17/18 E2E integration & tenant isolation', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-20', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const schoolA = fixtures.schools.schoolA.id;
        const branchA1 = fixtures.branches.schoolABranch1.id;
        platformStore.schools.set(schoolA, fixtures.schools.schoolA);
        platformStore.branches.set(branchA1, fixtures.branches.schoolABranch1);
        platformStore.schools.set(fixtures.schools.schoolB.id, fixtures.schools.schoolB);
        const presetsA = roles.seedSchoolPresets(schoolA);
        phase2Store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId: schoolA,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId: schoolA,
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
        const files = new PrivateFileStorageService(audit);
        const students = new StudentProfileService(authz, files, audit, outbox);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-20');
        const practised = new FakePractisedVehicleHistoryAdapter();
        let execSvc;
        const fleet = new FleetService(platformStore, authz, settings, { findExecutionByVehicleAndTime: (p) => execSvc.findExecutionByVehicleAndTime(p) }, idempotency, audit, outbox);
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, practised, scheduler, idempotency, audit, outbox);
        execSvc = new SessionExecutionService(authz, settings, matrix, fleet, scheduling, ledger, idempotency, audit, outbox);
        const licenceApps = new LicenceApplicationService(authz, settings, rules, audit, outbox);
        const finance = new Phase15FinanceService(authz, guardianLinks, idempotency, audit, outbox);
        const phase14 = new Phase14TestService(authz, settings, rules, catalog, scheduling, practised, licenceApps, finance, // REAL Phase 15 IPaymentGateEligibilityPort!
        idempotency, audit, outbox);
        const notifs = new Phase17NotificationService(authz, settings, guardianLinks, audit, outbox);
        const analytics = new Phase18AnalyticsService(authz, settings, fleet, execSvc, licenceApps, phase14, finance, audit, outbox);
        const migration = new Phase20MigrationService(platformStore, authz, students, ledger, licenceApps, finance, idempotency, audit, outbox);
        const ctxA = fixtures.contexts.schoolAAdmin;
        const rule = await rules.publishRuleVersion(ctxA, {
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
        // 1. Legacy Migration: Preview with missing LL date warning -> Commit -> Reconcile -> Rollback -> Re-commit
        const preview = await migration.stageAndPreviewBatch(ctxA, {
            branchId: branchA1,
            rows: [
                {
                    legacyRef: 'LEG-01',
                    branchId: branchA1,
                    fullName: 'Meera Nair',
                    phone: '+919876543201',
                    existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
                    llNumber: 'KA01-LL-2001',
                    llIssueDate: null,
                    llValidUntil: null,
                    vehicleCategory: 'FOUR_WHEELER_CAR',
                    remainingLessonCredits: 13,
                    openingReceivableAmount: '2000.00',
                    openingGovtFeePendingAmount: '500.00',
                    openingAdvanceCreditAmount: '0.00',
                },
                {
                    legacyRef: 'LEG-02',
                    branchId: branchA1,
                    fullName: 'Arjun Menon',
                    phone: '+919876543202',
                    existingLicenceStatus: ExistingLicenceStatus.NONE,
                    vehicleCategory: 'FOUR_WHEELER_CAR',
                    remainingLessonCredits: 8,
                    openingReceivableAmount: '0.00',
                    openingGovtFeePendingAmount: '0.00',
                    openingAdvanceCreditAmount: '0.00',
                },
            ],
        });
        assert.equal(preview.status, MigrationBatchStatus.PREVIEWED);
        assert.equal(preview.warnings.length, 1);
        // Must acknowledge warnings before commit
        await assert.rejects(() => migration.commitBatch(ctxA, {
            migrationBatchId: preview.id,
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            acknowledgeWarnings: false,
            idempotencyKey: 'mig-no-ack',
        }), MigrationError);
        const committed = await migration.commitBatch(ctxA, {
            migrationBatchId: preview.id,
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            acknowledgeWarnings: true,
            idempotencyKey: 'mig-commit-1',
        });
        assert.equal(committed.status, MigrationBatchStatus.COMMITTED);
        assert.equal(committed.reconciliation?.balanced, true);
        assert.equal(committed.reconciliation?.importedStudentCount, 2);
        assert.equal(committed.reconciliation?.llDateRequiresVerificationCount, 1);
        assert.equal(committed.reconciliation?.importedRemainingCredits, 21);
        // Rollback & Re-commit drill
        const rolledBack = await migration.rollbackBatch(ctxA, committed.id);
        assert.equal(rolledBack.status, MigrationBatchStatus.ROLLED_BACK);
        const preview2 = await migration.stageAndPreviewBatch(ctxA, {
            branchId: branchA1,
            rows: [
                {
                    legacyRef: 'LEG-01',
                    branchId: branchA1,
                    fullName: 'Meera Nair',
                    phone: '+919876543201',
                    existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
                    llNumber: 'KA01-LL-2001',
                    llIssueDate: '2026-04-01',
                    llValidUntil: '2026-10-01',
                    vehicleCategory: 'FOUR_WHEELER_CAR',
                    remainingLessonCredits: 13,
                    openingReceivableAmount: '2000.00',
                    openingGovtFeePendingAmount: '500.00',
                    openingAdvanceCreditAmount: '0.00',
                },
            ],
        });
        const recommitted = await migration.commitBatch(ctxA, {
            migrationBatchId: preview2.id,
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            acknowledgeWarnings: true,
            idempotencyKey: 'mig-recommit-1',
        });
        assert.equal(recommitted.reconciliation?.balanced, true);
        // 2. Real Cross-Phase E2E: Phase 15 Invoice -> Phase 14 paymentGateMode=BLOCK -> Pay -> Schedule DL -> Pass -> Phase 17 Post-Pass -> Phase 18 Overview
        await settings.updateSchoolSettings(ctxA, {
            paymentGateMode: PaymentGateMode.BLOCK,
            postPassTrigger: PostPassTrigger.ON_OFFICIAL_DL_PASS,
            reviewRequestUrl: 'https://g.page/r/e2e-review',
            offerNextCourseOnPass: true,
        });
        const highway = await catalog.createProduct(ctxA, {
            code: 'HWY-20',
            name: 'Highway Mastery',
            description: 'Post-DL highway course',
            productType: ProductType.REFRESHER,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            requiresDualControl: false,
            requiresLicenceTrack: false,
            entitlementTemplate: {
                practicalLessonCount: 4,
                practicalLessonDurationMinutes: 60,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 90,
            },
            branchIds: [branchA1],
        });
        const llRec = await licenceApps.onboardExistingLlValidity(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            vehicleCategories: ['FOUR_WHEELER_CAR'],
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            issueDate: '2026-04-01',
            validUntil: '2026-10-01',
            llNumber: 'KA01-LL-E2E',
            nowUtc: new Date('2026-06-15T10:00:00.000Z'),
        });
        const dlApp = await licenceApps.createApplication(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.DRIVING_LICENCE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            prerequisiteLlRecordId: llRec.id,
        });
        const inv = await finance.createAndIssueInvoice(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            sourceType: InvoiceSourceType.ENROLLMENT,
            sourceId: 'enr-e2e',
            currency: 'INR',
            lines: [
                {
                    description: 'DL Test Fee',
                    revenueCategory: RevenueCategory.LICENCE_SERVICE,
                    isGovernmentFee: false,
                    dueBeforeTest: true,
                    unitPrice: '1000.00',
                    taxRatePercent: 18,
                },
            ],
            idempotencyKey: 'inv-e2e',
        });
        // Real Phase 15 unpaid balance blocks Phase 14 scheduling!
        await assert.rejects(() => phase14.scheduleOfficialTest(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            enrollmentId: 'enr-e2e',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-15T10:00:00.000Z',
            idempotencyKey: 'dl-e2e-blk',
        }));
        // Paying clears the real Phase 15 gate
        await finance.recordPayment(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            invoiceId: inv.id,
            amount: '1180.00',
            method: PaymentMethod.UPI,
            idempotencyKey: 'pay-e2e',
        });
        const dlTest = await phase14.scheduleOfficialTest(ctxA, {
            branchId: branchA1,
            studentId: 'stu-e2e',
            enrollmentId: 'enr-e2e',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-15T10:00:00.000Z',
            idempotencyKey: 'dl-e2e-ok',
        });
        await phase14.recordOfficialTestResult(ctxA, {
            testId: dlTest.id,
            officialResult: OfficialTestResult.PASS,
        });
        // Phase 17 renders post-pass notification
        const ppNtf = await notifs.handlePostPassEvent({
            schoolId: schoolA,
            branchId: branchA1,
            studentUserId: 'stu-e2e',
            sourceRecordId: dlTest.id,
            reviewRequestUrl: 'https://g.page/r/e2e-review',
            offerNextCourseOnPass: true,
            nextCourseNames: [highway.name],
            channels: [],
        });
        assert.ok(ppNtf.body.includes('https://g.page/r/e2e-review'));
        // Phase 18 reflects 100% DL pass rate
        const overview = await analytics.getOverview(ctxA, {
            branchId: branchA1,
            preset: AnalyticsDatePreset.THIS_MONTH,
        });
        assert.equal(overview.passRates.dlPracticalFirstAttempt.passRatePercent, 100);
        // 3. Cross-school tenant isolation negative check (School B admin cannot rollback School A batch)
        const presetsB = roles.seedSchoolPresets(fixtures.schools.schoolB.id);
        phase2Store.memberships.set('mem-b-admin', {
            id: 'mem-b-admin',
            userId: fixtures.contexts.schoolBAdmin.actor.userId,
            schoolId: fixtures.schools.schoolB.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-b-admin',
            schoolId: fixtures.schools.schoolB.id,
            roleId: presetsB.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        await assert.rejects(() => migration.rollbackBatch(fixtures.contexts.schoolBAdmin, recommitted.id), TenantAuthorizationError);
        assert.equal(PHASE20_UI_PAGES.length, 3);
    });
});
//# sourceMappingURL=e2e-and-migration.test.js.map