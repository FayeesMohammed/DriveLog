import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, CANONICAL_PERMISSIONS, createMultiSchoolTestFixtures, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, GuardianLinkFlag, MembershipKind, ProfileType, SchoolRole, ScopeKind, SoDRuleKey, SystemRoleKey, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, ExponentialRateLimiter, FederatedSearchService, InMemoryAuditLogService, PrivilegeEscalationError, RolesService, SearchValidationError, SeparationOfDutiesError, SeparationOfDutiesService, SessionService, SYSTEM_ROLE_PRESETS, UserSearchProvider, validateRouteManifest, } from '@driveflow/api';
describe('Phase 2: Canonical Registry, Presets, Scopes, Escalation, SoD & Federated Search', () => {
    function setup() {
        const store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const sessions = new SessionService('jwt-sec', audit);
        const roles = new RolesService(store, sessions, audit);
        const assignments = new FakeAssignmentLookupAdapter();
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        const authz = new AuthorizationService(store, assignments, guardianLinks, audit);
        const sod = new SeparationOfDutiesService(store, authz, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const schoolAPresets = roles.seedSchoolPresets(fixtures.schools.schoolA.id);
        const schoolBPresets = roles.seedSchoolPresets(fixtures.schools.schoolB.id);
        // Seed School A Admin
        store.users.set(fixtures.contexts.schoolAAdmin.actor.userId, {
            id: fixtures.contexts.schoolAAdmin.actor.userId,
            email: 'admin@alpha.example',
            phoneE164: '+15550000001',
            fullName: 'Alpha Admin',
            passwordHash: null,
            status: AccountStatus.ACTIVE,
            mustChangePassword: false,
            createdAt: new Date().toISOString(),
        });
        store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId: fixtures.schools.schoolA.id,
            roleId: schoolAPresets.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        return {
            store,
            audit,
            sessions,
            roles,
            assignments,
            guardianLinks,
            authz,
            sod,
            fixtures,
            schoolAPresets,
            schoolBPresets,
        };
    }
    it('18.1 & 18.2 Presets match canonical boundaries and route manifest validation rejects undeclared routes', () => {
        assert.ok(CANONICAL_PERMISSIONS.length >= 200);
        const fdKeys = new Set(SYSTEM_ROLE_PRESETS[SystemRoleKey.FRONT_DESK].grants.map((g) => g.permissionKey));
        assert.equal(fdKeys.has('CAN_COLLECT_PAYMENTS'), false);
        assert.equal(fdKeys.has('CAN_APPROVE_REFUNDS'), false);
        assert.equal(fdKeys.has('CAN_VIEW_BOOKINGS'), true);
        const accKeys = new Set(SYSTEM_ROLE_PRESETS[SystemRoleKey.ACCOUNTS].grants.map((g) => g.permissionKey));
        assert.equal(accKeys.has('CAN_COLLECT_PAYMENTS'), true);
        assert.equal(accKeys.has('CAN_APPROVE_REFUNDS'), false);
        assert.equal(accKeys.has('CAN_APPROVE_PAYROLL'), false);
        const bmKeys = new Set(SYSTEM_ROLE_PRESETS[SystemRoleKey.BRANCH_MANAGER].grants.map((g) => g.permissionKey));
        assert.equal(bmKeys.has('CAN_APPROVE_PAYROLL'), false);
        assert.equal(bmKeys.has('CAN_MANAGE_PAYROLL'), false);
        assert.equal(bmKeys.has('CAN_VIEW_FINANCIAL_RECORDS'), true);
        assert.throws(() => validateRouteManifest([{ method: 'GET', path: '/api/secret', isPublic: false }]));
        validateRouteManifest([
            { method: 'GET', path: '/health', isPublic: true },
            { method: 'GET', path: '/api/users', isPublic: false, permission: 'CAN_VIEW_USERS' },
        ]);
    });
    it('18.4 Scopes: Instructor ASSIGNED, Student OWN, and Guardian LINKED with enabled flags', async () => {
        const { store, assignments, guardianLinks, authz, fixtures, schoolAPresets } = setup();
        // Instructor
        store.memberships.set('mem-inst', {
            id: 'mem-inst',
            userId: 'inst-1',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.INSTRUCTOR,
            status: AccountStatus.ACTIVE,
            allBranches: false,
            assignedBranchIds: [fixtures.branches.schoolABranch1.id],
        });
        store.userRoles.push({
            membershipId: 'mem-inst',
            schoolId: fixtures.schools.schoolA.id,
            roleId: schoolAPresets.get(SystemRoleKey.INSTRUCTOR).id,
            branchRestrictionMode: BranchRestrictionMode.SELECTED,
        });
        assignments.setAssignments(fixtures.schools.schoolA.id, 'inst-1', ['stu-10', 'stu-11']);
        const instCtx = {
            ...fixtures.contexts.schoolABranch1,
            actor: { userId: 'inst-1', isSystem: false, schoolRole: SchoolRole.INSTRUCTOR },
        };
        const instScope = await authz.scopeFilter(instCtx, 'CAN_VIEW_STUDENTS');
        assert.equal(instScope.scopeKind, ScopeKind.ASSIGNED);
        assert.deepEqual(instScope.assignedStudentIds, ['stu-10', 'stu-11']);
        // Guardian with LINKED scope
        store.memberships.set('mem-guard', {
            id: 'mem-guard',
            userId: 'guard-1',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.GUARDIAN,
            role: SchoolRole.GUARDIAN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        store.userRoles.push({
            membershipId: 'mem-guard',
            schoolId: fixtures.schools.schoolA.id,
            roleId: schoolAPresets.get(SystemRoleKey.PARENT).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        guardianLinks.setLinks(fixtures.schools.schoolA.id, 'guard-1', [
            { studentId: 'stu-linked', enabled: true, flags: [GuardianLinkFlag.VIEW_TRAINING] },
            { studentId: 'stu-disabled', enabled: false, flags: [GuardianLinkFlag.VIEW_TRAINING] },
        ]);
        const guardCtx = {
            ...fixtures.contexts.schoolAAdmin,
            actor: { userId: 'guard-1', isSystem: false, schoolRole: SchoolRole.GUARDIAN },
        };
        const guardScope = await authz.scopeFilter(guardCtx, 'CAN_VIEW_OWN_TRAINING');
        assert.equal(guardScope.scopeKind, ScopeKind.LINKED);
        assert.deepEqual(guardScope.linkedStudentIds, ['stu-linked']);
        // Student OWN scope + implicit baseline grant
        store.memberships.set('mem-stu', {
            id: 'mem-stu',
            userId: 'stu-user-1',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STUDENT,
            role: SchoolRole.STUDENT,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        store.profileLinks.push({
            userId: 'stu-user-1',
            schoolId: fixtures.schools.schoolA.id,
            profileType: ProfileType.STUDENT,
            profileId: 'stu-profile-99',
        });
        const stuCtx = {
            ...fixtures.contexts.schoolAAdmin,
            actor: { userId: 'stu-user-1', isSystem: false, schoolRole: SchoolRole.STUDENT },
        };
        const ownScope = await authz.scopeFilter(stuCtx, 'CAN_VIEW_OWN_PROFILE');
        assert.equal(ownScope.scopeKind, ScopeKind.OWN);
        assert.equal(ownScope.ownProfileId, 'stu-profile-99');
    });
    it('18.5 Privilege escalation protection: custom role ★ block, self-grant block, last-admin block', async () => {
        const { roles, fixtures } = setup();
        // Custom role cannot include ★ key (CAN_MANAGE_SECURITY_POLICY)
        await assert.rejects(() => roles.createCustomRole(fixtures.contexts.schoolAAdmin, {
            name: 'Bad Role',
            description: 'Invalid',
            permissions: [{ permissionKey: 'CAN_MANAGE_SECURITY_POLICY', scopeKind: ScopeKind.SCHOOL }],
        }), PrivilegeEscalationError);
        // Cannot grant permissions to self
        await assert.rejects(() => roles.grantDirectPermission(fixtures.contexts.schoolAAdmin, 'mem-a-admin', 'CAN_VIEW_USERS', ScopeKind.SCHOOL), PrivilegeEscalationError);
        // Cannot deactivate self or last ADMIN
        await assert.rejects(() => roles.deactivateMember(fixtures.contexts.schoolAAdmin, 'mem-a-admin'), PrivilegeEscalationError);
    });
    it('18.6 Separation of Duties: blocks same-actor approval, enforces non-waivable payee rule, supports audited waivers', async () => {
        const { sod, fixtures } = setup();
        await assert.rejects(() => sod.assertSeparationOfDuties({
            ctx: fixtures.contexts.schoolAAdmin,
            ruleKey: SoDRuleKey.REFUND,
            initiatorId: 'u1',
            approverId: 'u1',
        }), SeparationOfDutiesError);
        // Create waiver with CAN_MANAGE_SECURITY_POLICY
        const waiver = await sod.createWaiver(fixtures.contexts.schoolAAdmin, {
            ruleKey: SoDRuleKey.REFUND,
            reason: 'Single-staffed branch weekend exception',
        });
        const res = await sod.assertSeparationOfDuties({
            ctx: fixtures.contexts.schoolAAdmin,
            ruleKey: SoDRuleKey.REFUND,
            initiatorId: 'u1',
            approverId: 'u1',
        });
        assert.equal(res.waived, true);
        assert.equal(res.waiverId, waiver.id);
        // Non-waivable: payee cannot approve own payroll even if waiver attempted
        await assert.rejects(() => sod.assertSeparationOfDuties({
            ctx: fixtures.contexts.schoolAAdmin,
            ruleKey: SoDRuleKey.PAYROLL_APPROVAL,
            initiatorId: 'prep-1',
            approverId: 'inst-1',
            concernedSubjectId: 'inst-1',
        }), SeparationOfDutiesError);
    });
    it('18.10 Federated search masks phone numbers, enforces min length, and respects school isolation', async () => {
        const { store, authz, fixtures } = setup();
        const search = new FederatedSearchService(authz, new ExponentialRateLimiter(20, 1000, 10_000));
        search.registerProvider(new UserSearchProvider(store));
        await assert.rejects(() => search.search(fixtures.contexts.schoolAAdmin, { query: 'ab' }), SearchValidationError);
        const res = await search.search(fixtures.contexts.schoolAAdmin, { query: 'Alpha' });
        assert.equal(res.total, 1);
        assert.equal(res.items[0].maskedIdentifier, '***0001');
        // School B admin sees 0 School A users
        const resB = await search.search(fixtures.contexts.schoolBAdmin, { query: 'Alpha' });
        assert.equal(resB.total, 0);
    });
});
//# sourceMappingURL=registry-rbac-scopes-sod-search.test.js.map