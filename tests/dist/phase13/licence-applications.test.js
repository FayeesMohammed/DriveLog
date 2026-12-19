import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, DlWaitStatus, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, LicenceApplicationStatus, LicenceApplicationType, LLValidityStatus, MembershipKind, SchoolRole, SystemRoleKey, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, IdempotencyService, InMemoryAuditLogService, LicenceApplicationError, LicenceApplicationService, LicenceRulesService, RolesService, SchoolSettingsService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE13_UI_PAGES } from '@driveflow/web';
describe('Phase 13: Licence Applications, LL Validity, 30-Day Wait Period & Pipelines', () => {
    it('5.1-5.9 Opt-out for non-licence track, direct HAS_LL onboarding, timezone countdowns, 30-day wait guard & idempotent reminders', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-13', audit);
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
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const licenceRules = new LicenceRulesService(authz, audit, outbox);
        const licenceSvc = new LicenceApplicationService(authz, settings, licenceRules, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        await settings.updateSchoolSettings(adminCtx, { schoolTimezone: 'Asia/Kolkata' });
        const rule = await licenceRules.publishRuleVersion(adminCtx, {
            jurisdictionCode: 'IN-KL',
            jurisdictionName: 'Kerala RTO',
            licenceCategoryCode: 'LMV',
            minAgeYears: 18,
            llValidityDays: 180,
            dlWaitAfterLlDays: 30,
            expiryReminderLeadDays: [30, 15, 7, 1, 0],
            waitPeriodEndNotifyDays: [3, 0],
            requiredDocuments: { LL: ['ID_PROOF'], DL: ['LL_COPY'] },
            effectiveFrom: '2026-01-01',
        });
        // 1. Refresher / non-licence track opt-out
        await assert.rejects(() => licenceSvc.createApplication(adminCtx, {
            branchId: branch1,
            studentId: 'stu-ref',
            requiresLicenceTrack: false,
            applicationType: LicenceApplicationType.LEARNER_LICENCE,
            vehicleCategory: 'LMV',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
        }), LicenceApplicationError);
        // 2. HAS_LL missing dates -> DATE_REQUIRES_VERIFICATION
        const missingDatesLl = await licenceSvc.onboardExistingLlValidity(adminCtx, {
            branchId: branch1,
            studentId: 'stu-missing',
            vehicleCategories: ['LMV'],
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            llNumber: 'KL01-LL-001',
        });
        assert.equal(missingDatesLl.validityStatus, LLValidityStatus.DATE_REQUIRES_VERIFICATION);
        assert.equal(missingDatesLl.dlWaitStatus, DlWaitStatus.DATE_REQUIRES_VERIFICATION);
        // 3. Direct HAS_LL onboarding with issueDate = 2026-03-01, checked at 2026-03-10 (waiting 30d)
        const llRec = await licenceSvc.onboardExistingLlValidity(adminCtx, {
            branchId: branch1,
            studentId: 'stu-13',
            vehicleCategories: ['LMV'],
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            llNumber: 'KL01-LL-2026',
            issueDate: '2026-03-01',
            nowUtc: new Date('2026-03-10T10:00:00.000Z'),
        });
        assert.equal(llRec.validityStatus, LLValidityStatus.ACTIVE);
        assert.equal(llRec.dlEligibleFromDate, '2026-03-31');
        assert.equal(llRec.dlWaitStatus, DlWaitStatus.WAITING);
        // 4. Create DL application directly linked to LLValidityRecord
        const dlApp = await licenceSvc.createApplication(adminCtx, {
            branchId: branch1,
            studentId: 'stu-13',
            requiresLicenceTrack: true,
            applicationType: LicenceApplicationType.DRIVING_LICENCE,
            vehicleCategory: 'LMV',
            ruleTemplateId: rule.templateId,
            ruleVersionNumber: 1,
            prerequisiteLlRecordId: llRec.id,
        });
        // Document gate blocks DOCS_VERIFIED until LL_COPY verified
        await assert.rejects(() => licenceSvc.transitionStatus(adminCtx, {
            applicationId: dlApp.id,
            toStatus: LicenceApplicationStatus.DOCS_VERIFIED,
        }), LicenceApplicationError);
        await licenceSvc.linkVerifiedDocument(adminCtx, dlApp.id, 'LL_COPY', 'doc-ll-13');
        await licenceSvc.transitionStatus(adminCtx, {
            applicationId: dlApp.id,
            toStatus: LicenceApplicationStatus.DOCS_VERIFIED,
        });
        // Hard 30-day wait guard blocks TEST_READY before dlEligibleFromDate
        await assert.rejects(() => licenceSvc.transitionStatus(adminCtx, {
            applicationId: dlApp.id,
            toStatus: LicenceApplicationStatus.TEST_READY,
        }), LicenceApplicationError);
        // 5. Idempotent reminder dispatch at 3 days before dlEligibleFromDate (2026-03-28)
        const sent1 = await licenceSvc.dispatchScheduledReminders(adminCtx, rule.templateId, 1, new Date('2026-03-28T06:00:00.000Z'));
        const sent2 = await licenceSvc.dispatchScheduledReminders(adminCtx, rule.templateId, 1, new Date('2026-03-28T08:00:00.000Z'));
        assert.equal(sent1, 1);
        assert.equal(sent2, 0); // idempotent on same day/threshold
        const pipeline = await licenceSvc.getPipeline(adminCtx, LicenceApplicationType.DRIVING_LICENCE, branch1);
        assert.equal(pipeline.applications.length, 1);
        assert.equal(PHASE13_UI_PAGES.length, 4);
    });
});
//# sourceMappingURL=licence-applications.test.js.map