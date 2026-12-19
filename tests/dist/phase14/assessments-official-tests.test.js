import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, DueBeforeTestGateStatus, ExtraLessonSourceType, ExtraLessonStatus, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, FakePaymentGateEligibilityAdapter, FakePractisedVehicleHistoryAdapter, LicenceApplicationType, MembershipKind, OfficialTestResult, OfficialTestType, PaymentGateMode, Phase14AssessmentOutcome, PostPassTrigger, ProductType, SchoolRole, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, CourseCatalogService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, LicenceApplicationService, LicenceRulesService, Phase14TestError, Phase14TestService, RolesService, SchedulerService, SchedulingService, SchoolSettingsService, SessionOutcomeMatrixService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE14_UI_PAGES } from '@driveflow/web';
describe('Phase 14: Internal Assessments, Official LL/DL Tests, Payment Gate, Extra Lessons & Post-Pass', () => {
    it('5.1-5.8 Canonical outcome, dueBeforeTest gate, LL vs DL separation, same-car DL reservation, extra-lesson loop & sole post-pass emitter', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-14', audit);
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
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const rules = new LicenceRulesService(authz, audit, outbox);
        const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
        const catalog = new CourseCatalogService(platformStore, authz, settings, idempotency, audit, outbox);
        const instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const fleet = new FleetService(platformStore, authz, settings, { findExecutionByVehicleAndTime: async () => null }, idempotency, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const practised = new FakePractisedVehicleHistoryAdapter();
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-14');
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, practised, scheduler, idempotency, audit, outbox);
        const licenceApps = new LicenceApplicationService(authz, settings, rules, audit, outbox);
        const paymentGate = new FakePaymentGateEligibilityAdapter();
        const phase14 = new Phase14TestService(authz, settings, rules, catalog, scheduling, practised, licenceApps, paymentGate, idempotency, audit, outbox);
        const ctx = fixtures.contexts.schoolAAdmin;
        // Seed Phase 4 products + nextCoursePathways
        const carCourse = await catalog.createProduct(ctx, {
            code: 'CAR-BASIC',
            name: 'Car Beginner Course',
            description: 'Beginner manual car course',
            productType: ProductType.COURSE_PACKAGE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            requiresDualControl: true,
            requiresLicenceTrack: true,
            entitlementTemplate: {
                practicalLessonCount: 20,
                practicalLessonDurationMinutes: 45,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 2,
                includesTheoryAccess: true,
                validityDays: 180,
            },
            branchIds: [branchId],
        });
        const highwayCourse = await catalog.createProduct(ctx, {
            code: 'CAR-HIGHWAY',
            name: 'Highway & Defensive Driving',
            description: 'Post-pass highway refresher course',
            productType: ProductType.REFRESHER,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            requiresDualControl: false,
            requiresLicenceTrack: false,
            entitlementTemplate: {
                practicalLessonCount: 5,
                practicalLessonDurationMinutes: 60,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 90,
            },
            branchIds: [branchId],
        });
        await catalog.configureNextCoursePathways(ctx, carCourse.id, [
            { targetProductId: highwayCourse.id, displayOrder: 1, displayPitch: 'Master highways next' },
        ]);
        // Seed Phase 8 vehicle (student practised in this car)
        const veh = await fleet.createVehicle(ctx, {
            branchId,
            registrationNumber: 'KA01AB1234',
            make: 'Maruti',
            model: 'Swift',
            year: 2024,
            fuelType: 'PETROL',
            seatingCapacity: 5,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
        });
        practised.setHistory(schoolId, 'stu-1', [{ vehicleId: veh.id, completedLessonCount: 14 }]);
        // 1. Internal assessment with NEEDS_IMPROVEMENT + ExtraLessonRecommendation loop
        const assess1 = await phase14.recordInternalAssessment(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            sourceProductId: carCourse.id,
            instructorId: 'inst-1',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            outcome: Phase14AssessmentOutcome.NEEDS_IMPROVEMENT,
            readinessNotes: 'Needs reverse parking practice',
            recommendedExtraLessons: 2,
            recommendedFocusAreas: ['reverse_parking'],
            idempotencyKey: 'ida-1',
        });
        assert.equal(assess1.outcome, Phase14AssessmentOutcome.NEEDS_IMPROVEMENT);
        const latestForPhase11 = await phase14.getLatestInternalAssessment({
            schoolId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
        });
        assert.equal(latestForPhase11?.outcome, Phase14AssessmentOutcome.NEEDS_IMPROVEMENT);
        const extraRec = await phase14.createExtraLessonRecommendation(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            sourceType: ExtraLessonSourceType.INTERNAL_ASSESSMENT,
            sourceRecordId: assess1.id,
            recommendedLessonCount: 2,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            focusNotes: 'Reverse parking',
        });
        const completedRec = await phase14.updateExtraLessonRecommendation(ctx, {
            recommendationId: extraRec.id,
            status: ExtraLessonStatus.COMPLETED,
            linkedPurchaseId: 'pur-extra-1',
            linkedBookingIds: ['bkg-extra-1', 'bkg-extra-2'],
        });
        assert.equal(completedRec.status, ExtraLessonStatus.COMPLETED);
        assert.equal(completedRec.linkedBookingIds.length, 2);
        // 2. Seed Phase 13 LL & DL applications + active LLValidityRecord past 30-day wait
        const rule = await rules.publishRuleVersion(ctx, {
            jurisdictionCode: 'IN-KA',
            jurisdictionName: 'Karnataka RTO',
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
        const llApp = await licenceApps.createApplication(ctx, {
            branchId,
            studentId: 'stu-1',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.LEARNER_LICENCE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
        });
        // LL_ONLINE_THEORY rejects vehicle reservation
        await assert.rejects(() => phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            licenceApplicationId: llApp.id,
            testType: OfficialTestType.LL_ONLINE_THEORY,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-01T10:00:00.000Z',
            requestTestVehicle: true,
            idempotencyKey: 'll-bad-veh',
        }), Phase14TestError);
        const llTest = await phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            licenceApplicationId: llApp.id,
            testType: OfficialTestType.LL_ONLINE_THEORY,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-01T10:00:00.000Z',
            idempotencyKey: 'll-ok-1',
        });
        assert.equal(llTest.testVehicleReservationId, null);
        assert.equal(llTest.attemptNumber, 1);
        // Onboard LL issued 45 days ago -> eligible for DL
        const llRec = await licenceApps.onboardExistingLlValidity(ctx, {
            branchId,
            studentId: 'stu-1',
            vehicleCategories: ['FOUR_WHEELER_CAR'],
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            issueDate: '2026-04-01',
            validUntil: '2026-10-01',
            llNumber: 'KA01-LL-999',
            nowUtc: new Date('2026-06-15T10:00:00.000Z'),
        });
        const dlApp = await licenceApps.createApplication(ctx, {
            branchId,
            studentId: 'stu-1',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.DRIVING_LICENCE,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            prerequisiteLlRecordId: llRec.id,
        });
        // 3. Payment gate BLOCK without override fails; with override succeeds
        await settings.updateSchoolSettings(ctx, { paymentGateMode: PaymentGateMode.BLOCK });
        paymentGate.setEligibility(schoolId, 'stu-1', {
            hasUnpaidDueBeforeTest: true,
            unpaidAmount: '1500.00',
            currency: 'INR',
        });
        await assert.rejects(() => phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-15T10:00:00.000Z',
            requestTestVehicle: true,
            idempotencyKey: 'dl-blocked',
        }), Phase14TestError);
        const dlAttempt1 = await phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-15T10:00:00.000Z',
            requestTestVehicle: true,
            overridePaymentGate: true,
            overrideReason: 'Parent promised settlement at RTO counter',
            idempotencyKey: 'dl-override-1',
        });
        assert.equal(dlAttempt1.dueBeforeTestGateStatus, DueBeforeTestGateStatus.ADMIN_OVERRIDDEN);
        assert.equal(dlAttempt1.preferredSameVehicleId, veh.id);
        assert.ok(dlAttempt1.testVehicleReservationId);
        // Record FAIL on attempt 1 -> enforces 7-day retest wait
        const dlFail1 = await phase14.recordOfficialTestResult(ctx, {
            testId: dlAttempt1.id,
            officialResult: OfficialTestResult.FAIL,
            conductedAtUtc: '2026-06-15T10:30:00.000Z',
            sourceProductId: carCourse.id,
        });
        assert.equal(dlFail1.nextEligibleRetestDate, '2026-06-22');
        // Attempt 2 before 2026-06-22 is blocked
        paymentGate.setEligibility(schoolId, 'stu-1', {
            hasUnpaidDueBeforeTest: false,
            unpaidAmount: '0.00',
            currency: 'INR',
        });
        await assert.rejects(() => phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-18T10:00:00.000Z',
            idempotencyKey: 'dl-too-soon',
        }), Phase14TestError);
        // 4. Attempt 2 after retest wait passes & triggers sole Post-Pass event
        await settings.updateSchoolSettings(ctx, {
            postPassTrigger: PostPassTrigger.ON_OFFICIAL_DL_PASS,
            reviewRequestUrl: 'https://g.page/r/driveflow-review',
            offerNextCourseOnPass: true,
        });
        const dlAttempt2 = await phase14.scheduleOfficialTest(ctx, {
            branchId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
            licenceApplicationId: dlApp.id,
            prerequisiteLlRecordId: llRec.id,
            testType: OfficialTestType.DL_PRACTICAL,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            scheduledAtUtc: '2026-06-25T10:00:00.000Z',
            idempotencyKey: 'dl-pass-2',
        });
        assert.equal(dlAttempt2.attemptNumber, 2);
        const dlPass2 = await phase14.recordOfficialTestResult(ctx, {
            testId: dlAttempt2.id,
            officialResult: OfficialTestResult.PASS,
            conductedAtUtc: '2026-06-25T10:30:00.000Z',
            sourceProductId: carCourse.id,
        });
        assert.equal(dlPass2.officialResult, OfficialTestResult.PASS);
        // Re-recording PASS on same test must NOT emit duplicate post-pass log
        await phase14.recordOfficialTestResult(ctx, {
            testId: dlAttempt2.id,
            officialResult: OfficialTestResult.PASS,
            sourceProductId: carCourse.id,
        });
        const postPassLogs = phase14.listPostPassLogs(schoolId);
        assert.equal(postPassLogs.length, 1);
        assert.equal(postPassLogs[0].triggerType, PostPassTrigger.ON_OFFICIAL_DL_PASS);
        assert.equal(postPassLogs[0].reviewRequestUrlSnapshot, 'https://g.page/r/driveflow-review');
        assert.deepEqual(postPassLogs[0].nextCoursePathwayIds, [highwayCourse.id]);
        assert.equal(PHASE14_UI_PAGES.length, 5);
    });
});
//# sourceMappingURL=assessments-official-tests.test.js.map