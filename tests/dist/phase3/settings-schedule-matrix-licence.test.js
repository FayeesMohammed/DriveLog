import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, DepositMode, EntitlementTreatment, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, MembershipKind, PaymentGateMode, PinVerificationMode, PinVerificationStage, PostPassTrigger, SchoolRole, SessionOutcomeCode, SystemRoleKey, VehicleDocEnforcementMode, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, DEFAULT_OUTCOME_MATRIX_RULES, EventSchemaRegistry, ForbiddenError, IdempotencyService, InMemoryAuditLogService, LicenceRulesService, OperatingScheduleService, RolesService, SchoolSettingsService, SessionOutcomeMatrixService, SessionService, SettingsValidationError, TenantAuthorizationError, TransactionalOutboxService, } from '@driveflow/api';
import { buildSettingsConfirmationBanners, SCHOOL_SETTINGS_TABS, } from '@driveflow/web';
describe('Phase 3: School Settings, Operating Schedule, Outcome Matrix & Licence Rules', () => {
    function setup() {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const registry = new EventSchemaRegistry();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(registry, idempotency, audit);
        const sessions = new SessionService('jwt-sec-3', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
        platformStore.schools.set(fixtures.schools.schoolB.id, fixtures.schools.schoolB);
        platformStore.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
        platformStore.branches.set(fixtures.branches.schoolABranch2.id, fixtures.branches.schoolABranch2);
        platformStore.branches.set(fixtures.branches.schoolBBranch1.id, fixtures.branches.schoolBBranch1);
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
        // Instructor without CAN_MANAGE_SCHOOL_SETTINGS
        phase2Store.memberships.set('mem-a-inst', {
            id: 'mem-a-inst',
            userId: 'inst-no-settings',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.INSTRUCTOR,
            status: AccountStatus.ACTIVE,
            allBranches: false,
            assignedBranchIds: [fixtures.branches.schoolABranch1.id],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-inst',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.INSTRUCTOR).id,
            branchRestrictionMode: BranchRestrictionMode.SELECTED,
        });
        const settingsSvc = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const scheduleSvc = new OperatingScheduleService(platformStore, authz);
        const matrixSvc = new SessionOutcomeMatrixService(authz, audit, outbox);
        const licenceSvc = new LicenceRulesService(authz, audit, outbox);
        return {
            audit,
            outbox,
            fixtures,
            settingsSvc,
            scheduleSvc,
            matrixSvc,
            licenceSvc,
        };
    }
    it('9.1, 9.3, 9.4, 9.7 Precedence (Branch -> School -> Starter Default), fee keys, PIN/fleet keys, and canonical post-pass keys', async () => {
        const { settingsSvc, outbox, audit, fixtures } = setup();
        const schoolId = fixtures.schools.schoolA.id;
        const branch1 = fixtures.branches.schoolABranch1.id;
        const branch2 = fixtures.branches.schoolABranch2.id;
        // 1. Starter default
        const defCutoff = settingsSvc.resolveSetting(schoolId, 'cancellationCutoffMinutes', branch1);
        assert.equal(defCutoff.scope, 'STARTER_DEFAULT');
        assert.equal(defCutoff.value, 180);
        assert.equal(defCutoff.isStarterDefault, true);
        // rescheduleCutoffMinutes falls back to cancellationCutoffMinutes when unset
        const defResched = settingsSvc.resolveSetting(schoolId, 'rescheduleCutoffMinutes', branch1);
        assert.equal(defResched.value, 180);
        // 2. School setting overrides starter default
        await settingsSvc.updateSchoolSettings(fixtures.contexts.schoolAAdmin, {
            schoolTimezone: 'Asia/Kolkata',
            defaultCurrency: 'INR',
            defaultTrialLessonFee: 250,
            defaultExtraLessonFee: 450,
            defaultDepositMode: DepositMode.PERCENTAGE,
            defaultDepositValue: 50,
            paymentGateMode: PaymentGateMode.BLOCK,
            pinVerificationMode: PinVerificationMode.REQUIRED,
            pinVerificationStage: PinVerificationStage.PICKUP_AND_DROPOFF,
            vehicleDocEnforcementMode: VehicleDocEnforcementMode.BLOCK,
            postPassTrigger: PostPassTrigger.ON_OFFICIAL_DL_PASS,
            reviewRequestUrl: 'https://g.page/r/alpha-driving/review',
            offerNextCourseOnPass: true,
            cancellationCutoffMinutes: 240,
        });
        assert.equal(settingsSvc.resolveSetting(schoolId, 'schoolTimezone', branch2).scope, 'SCHOOL');
        assert.equal(settingsSvc.resolveSetting(schoolId, 'schoolTimezone', branch2).value, 'Asia/Kolkata');
        assert.equal(settingsSvc.resolveSetting(schoolId, 'postPassTrigger').value, PostPassTrigger.ON_OFFICIAL_DL_PASS);
        assert.equal(settingsSvc.resolveSetting(schoolId, 'reviewRequestUrl').value, 'https://g.page/r/alpha-driving/review');
        assert.equal(settingsSvc.resolveSetting(schoolId, 'offerNextCourseOnPass').value, true);
        // 3. Branch override overrides school setting
        const branch1AdminCtx = {
            ...fixtures.contexts.schoolAAdmin,
            branchId: branch1,
            branchRequirement: 'MANDATORY',
        };
        await settingsSvc.setBranchOverride(branch1AdminCtx, {
            cancellationCutoffMinutes: 120,
        });
        assert.equal(settingsSvc.resolveSetting(schoolId, 'cancellationCutoffMinutes', branch1).scope, 'BRANCH');
        assert.equal(settingsSvc.resolveSetting(schoolId, 'cancellationCutoffMinutes', branch1).value, 120);
        assert.equal(settingsSvc.resolveSetting(schoolId, 'cancellationCutoffMinutes', branch2).value, 240);
        // Non-overridable key rejected at branch level
        await assert.rejects(() => settingsSvc.setBranchOverride(branch1AdminCtx, {
            paymentGateMode: PaymentGateMode.NONE,
        }), SettingsValidationError);
        // Non-HTTPS reviewRequestUrl rejected
        await assert.rejects(() => settingsSvc.updateSchoolSettings(fixtures.contexts.schoolAAdmin, {
            reviewRequestUrl: 'http://insecure.example',
        }), SettingsValidationError);
        // Events & audit recorded
        assert.ok(audit.listBySchool(schoolId).length >= 2);
    });
    it('9.2 Multi-shift operating schedule, breaks, holidays, and special working days resolve accurately', async () => {
        const { scheduleSvc, fixtures } = setup();
        const schoolId = fixtures.schools.schoolA.id;
        const branch1 = fixtures.branches.schoolABranch1.id;
        await scheduleSvc.setShifts(fixtures.contexts.schoolAAdmin, null, [
            { name: 'Morning', startTime: '06:00', endTime: '12:00' },
            { name: 'Midday Break', startTime: '12:00', endTime: '15:00', isBreak: true },
            { name: 'Evening', startTime: '15:00', endTime: '20:00' },
        ]);
        const normalDay = scheduleSvc.resolveDaySchedule(schoolId, branch1, '2026-03-10');
        assert.equal(normalDay.isHoliday, false);
        assert.equal(normalDay.shifts.length, 2); // break excluded from bookable shifts
        await scheduleSvc.addHolidayOrSpecialDay(fixtures.contexts.schoolAAdmin, {
            branchId: branch1,
            date: '2026-03-15',
            label: 'Branch Maintenance Day',
            isSpecialWorkingDay: false,
        });
        const closedDay = scheduleSvc.resolveDaySchedule(schoolId, branch1, '2026-03-15');
        assert.equal(closedDay.isHoliday, true);
        assert.equal(closedDay.shifts.length, 0);
        await scheduleSvc.addHolidayOrSpecialDay(fixtures.contexts.schoolAAdmin, {
            date: '2026-03-22',
            label: 'Sunday Special Batch',
            isSpecialWorkingDay: true,
            customShifts: [{ name: 'Special Morning', startTime: '07:00', endTime: '11:00' }],
        });
        const specialDay = scheduleSvc.resolveDaySchedule(schoolId, branch1, '2026-03-22');
        assert.equal(specialDay.isHoliday, false);
        assert.equal(specialDay.shifts[0].name, 'Special Morning');
    });
    it('9.5 & 9.8 Versioned licence rules and immutable session outcome matrix versions', async () => {
        const { licenceSvc, matrixSvc, settingsSvc, fixtures } = setup();
        const schoolId = fixtures.schools.schoolA.id;
        const v1 = await licenceSvc.publishRuleVersion(fixtures.contexts.schoolAAdmin, {
            jurisdictionCode: 'IN-KL',
            jurisdictionName: 'Kerala RTO',
            licenceCategoryCode: 'LMV',
            minAgeYears: 18,
            llValidityDays: 180,
            dlWaitAfterLlDays: 30,
            dlTestWaitAfterFailDays: 7,
            requiredDocuments: { LL: ['ID_PROOF', 'ADDR_PROOF'], DL: ['LL_COPY'] },
            effectiveFrom: '2026-01-01',
            isStarterDefault: true,
        });
        assert.equal(v1.version, 1);
        assert.equal(v1.isStarterDefault, true);
        // UI confirmation banner flags unconfirmed starter default
        const banners = buildSettingsConfirmationBanners(settingsSvc.resolveAll(schoolId), [v1]);
        assert.ok(banners.some((b) => b.source === 'LICENCE_RULE'));
        assert.equal(SCHOOL_SETTINGS_TABS.length, 7);
        // Confirm starter default and mark referenced
        const confirmed = await licenceSvc.confirmStarterDefaultRule(fixtures.contexts.schoolAAdmin, v1.templateId, 1);
        assert.equal(confirmed.isStarterDefault, false);
        assert.ok(confirmed.confirmedAt);
        licenceSvc.markReferenced(schoolId, v1.templateId, 1);
        // Publishing v2 preserves v1
        const v2 = await licenceSvc.publishRuleVersion(fixtures.contexts.schoolAAdmin, {
            jurisdictionCode: 'IN-KL',
            jurisdictionName: 'Kerala RTO',
            licenceCategoryCode: 'LMV',
            minAgeYears: 18,
            llValidityDays: 180,
            dlWaitAfterLlDays: 30,
            dlTestWaitAfterFailDays: 14,
            requiredDocuments: { LL: ['ID_PROOF', 'ADDR_PROOF'], DL: ['LL_COPY'] },
            effectiveFrom: '2026-06-01',
        });
        assert.equal(v2.version, 2);
        assert.equal(licenceSvc.listVersions(schoolId, v1.templateId).length, 2);
        // Outcome matrix versioning
        const m1 = await matrixSvc.publishNewVersion(fixtures.contexts.schoolAAdmin, DEFAULT_OUTCOME_MATRIX_RULES);
        matrixSvc.markReferenced(schoolId, m1.version);
        const updatedRules = DEFAULT_OUTCOME_MATRIX_RULES.map((r) => r.outcomeCode === SessionOutcomeCode.CANCELLED_LATE
            ? { ...r, entitlementTreatment: EntitlementTreatment.RELEASE }
            : r);
        const m2 = await matrixSvc.publishNewVersion(fixtures.contexts.schoolAAdmin, updatedRules);
        assert.equal(m2.version, 2);
        assert.equal(matrixSvc.getVersion(schoolId, 1)?.rules.find((r) => r.outcomeCode === SessionOutcomeCode.CANCELLED_LATE)?.entitlementTreatment, EntitlementTreatment.CONSUME_FULL);
    });
    it('9.9 Enforces CAN_MANAGE_SCHOOL_SETTINGS and cross-school isolation', async () => {
        const { settingsSvc, fixtures } = setup();
        const instCtx = {
            ...fixtures.contexts.schoolABranch1,
            actor: { userId: 'inst-no-settings', isSystem: false, schoolRole: SchoolRole.INSTRUCTOR },
        };
        await assert.rejects(() => settingsSvc.updateSchoolSettings(instCtx, { defaultCurrency: 'EUR' }), ForbiddenError);
        // Cross-school branch lookup rejected
        assert.throws(() => settingsSvc.resolveSetting(fixtures.schools.schoolA.id, 'schoolTimezone', fixtures.branches.schoolBBranch1.id), TenantAuthorizationError);
    });
});
//# sourceMappingURL=settings-schedule-matrix-licence.test.js.map