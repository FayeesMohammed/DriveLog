import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createMultiSchoolTestFixtures,
  ExceptionalAccessStatus,
  FakePermissionResolverAdapter,
  SchoolStatus,
} from '@driveflow/contracts';
import { enforceTenantQueryArgs, TenantIsolationError } from '@driveflow/db';
import {
  BranchDependencyError,
  BranchService,
  createInMemoryPlatformStore,
  EventSchemaRegistry,
  IdempotencyService,
  InMemoryAuditLogService,
  OnboardingConflictError,
  PlatformOnboardingService,
  TenantAuthorizationError,
  TenantContextResolver,
  TransactionalOutboxService,
} from '@driveflow/api';

describe('Phase 1: School Onboarding, Tenant Isolation, Branch Isolation & Platform Admin', () => {
  function setup() {
    const store = createInMemoryPlatformStore();
    const audit = new InMemoryAuditLogService();
    const registry = new EventSchemaRegistry();
    const idempotency = new IdempotencyService();
    const outbox = new TransactionalOutboxService(registry, idempotency, audit);
    const onboarding = new PlatformOnboardingService(store, audit, outbox);
    const branchService = new BranchService(store, audit, outbox);
    const fixtures = createMultiSchoolTestFixtures();

    store.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
    store.schools.set(fixtures.schools.schoolB.id, fixtures.schools.schoolB);
    store.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
    store.branches.set(fixtures.branches.schoolABranch2.id, fixtures.branches.schoolABranch2);
    store.branches.set(fixtures.branches.schoolBBranch1.id, fixtures.branches.schoolBBranch1);
    store.branches.set(fixtures.branches.schoolBBranch2.id, fixtures.branches.schoolBBranch2);

    return { store, audit, outbox, onboarding, branchService, fixtures };
  }

  it('17.1 Platform admin creates school, initial branch, activates first admin, rejects duplicate code, records audit', async () => {
    const { onboarding, audit, fixtures } = setup();
    const res = await onboarding.createSchool(fixtures.platformAdmin.context, {
      code: 'GAMMA-DS',
      name: 'Gamma Driving School',
      timezone: 'America/Chicago',
      currency: 'USD',
      locale: 'en-US',
      initialBranch: { name: 'Gamma HQ', address: '1 Main St' },
      firstAdmin: { email: 'admin@gamma.example', fullName: 'Gamma Admin' },
    });

    assert.equal(res.school.status, SchoolStatus.PENDING_SETUP);
    assert.equal(res.initialBranch.isHeadquarters, true);
    assert.equal(res.initialBranch.schoolId, res.school.id);

    const activated = await onboarding.completeFirstAdminActivation(
      fixtures.platformAdmin.context,
      res.adminInvitationId,
      'user-gamma-admin',
    );
    assert.equal(activated.status, SchoolStatus.ACTIVE);

    await assert.rejects(
      () =>
        onboarding.createSchool(fixtures.platformAdmin.context, {
          code: 'gamma-ds',
          name: 'Duplicate',
          timezone: 'UTC',
          currency: 'USD',
          locale: 'en-US',
          initialBranch: { name: 'HQ' },
          firstAdmin: { email: 'a@b.com', fullName: 'A' },
        }),
      OnboardingConflictError,
    );

    assert.ok(audit.listAll().length >= 3);
  });

  it('17.2 Tenant isolation blocks cross-school reads, writes, updates, deletes & bulk ops', async () => {
    const { branchService, fixtures } = setup();

    const crossRead = await branchService.getBranch(
      fixtures.contexts.schoolAAdmin,
      fixtures.branches.schoolBBranch1.id,
    );
    assert.equal(crossRead, null);

    await assert.rejects(
      () =>
        branchService.deactivateBranch(
          fixtures.contexts.schoolAAdmin,
          fixtures.branches.schoolBBranch1.id,
        ),
      TenantAuthorizationError,
    );

    assert.throws(
      () =>
        enforceTenantQueryArgs(
          'StoredFile',
          'findMany',
          { where: { schoolId: fixtures.schools.schoolB.id } },
          fixtures.contexts.schoolAAdmin,
        ),
      TenantIsolationError,
    );

    assert.throws(
      () =>
        enforceTenantQueryArgs(
          'StoredFile',
          'create',
          { data: { schoolId: fixtures.schools.schoolB.id, storageKey: 'x' } },
          fixtures.contexts.schoolAAdmin,
        ),
      TenantIsolationError,
    );

    const scoped = enforceTenantQueryArgs(
      'StoredFile',
      'deleteMany',
      { where: { id: 'file-1' } },
      fixtures.contexts.schoolAAdmin,
    );
    assert.equal(scoped.where?.schoolId, fixtures.schools.schoolA.id);
  });

  it('17.3 Branch isolation enforces branch assignments, dependency guard, and inactive branch guard', async () => {
    const { store, audit, outbox, fixtures } = setup();
    const resolver = new TenantContextResolver(
      {
        findPlatformAdmin: async () => null,
        findSchoolById: async (id) => store.schools.get(id) ?? null,
        findMembership: async (userId, schoolId) => {
          if (userId === 'user-a-branch1' && schoolId === fixtures.schools.schoolA.id) {
            return fixtures.memberships.schoolABranch1User;
          }
          if (userId === 'user-a-admin' && schoolId === fixtures.schools.schoolA.id) {
            return fixtures.memberships.schoolAAdmin;
          }
          return null;
        },
        findBranch: async (schoolId, branchId) => {
          const b = store.branches.get(branchId);
          return b && b.schoolId === schoolId ? b : null;
        },
      },
      new FakePermissionResolverAdapter(),
    );

    await assert.rejects(
      () =>
        resolver.resolveContext({
          userId: 'user-a-branch1',
          requestedSchoolId: fixtures.schools.schoolA.id,
          requestedBranchId: fixtures.branches.schoolABranch2.id,
          correlationId: 'c1',
        }),
      TenantAuthorizationError,
    );

    const adminCtx = await resolver.resolveContext({
      userId: 'user-a-admin',
      requestedSchoolId: fixtures.schools.schoolA.id,
      requestedBranchId: fixtures.branches.schoolABranch2.id,
      correlationId: 'c2',
    });
    assert.equal(adminCtx.branchId, fixtures.branches.schoolABranch2.id);

    const guardedBranchSvc = new BranchService(
      store,
      audit,
      outbox,
      async () => true,
    );
    await assert.rejects(
      () =>
        guardedBranchSvc.deleteBranch(
          fixtures.contexts.schoolAAdmin,
          fixtures.branches.schoolABranch1.id,
        ),
      BranchDependencyError,
    );

    await guardedBranchSvc.deactivateBranch(
      fixtures.contexts.schoolAAdmin,
      fixtures.branches.schoolABranch2.id,
    );
    assert.throws(
      () =>
        guardedBranchSvc.assertBranchActiveForNewActivity(
          fixtures.contexts.schoolAAdmin,
          fixtures.branches.schoolABranch2.id,
        ),
      TenantAuthorizationError,
    );
  });

  it('17.4 Platform admin suspension preserves data, and exceptional access is time-limited, scoped, revocable, and audited', async () => {
    const { onboarding, store, audit, fixtures } = setup();

    assert.equal(
      await onboarding.hasActiveExceptionalAccess(
        fixtures.platformAdmin.userId,
        fixtures.schools.schoolA.id,
        'audit:read',
      ),
      false,
    );

    const grant = await onboarding.grantExceptionalAccess(
      fixtures.platformAdmin.context,
      {
        schoolId: fixtures.schools.schoolA.id,
        reason: 'Investigate support ticket #42',
        scope: ['audit:read'],
        durationMinutes: 30,
      },
    );
    assert.equal(grant.status, ExceptionalAccessStatus.ACTIVE);
    assert.equal(
      await onboarding.hasActiveExceptionalAccess(
        fixtures.platformAdmin.userId,
        fixtures.schools.schoolA.id,
        'audit:read',
      ),
      true,
    );

    const future = new Date(Date.now() + 60 * 60_000);
    assert.equal(
      await onboarding.hasActiveExceptionalAccess(
        fixtures.platformAdmin.userId,
        fixtures.schools.schoolA.id,
        'audit:read',
        future,
      ),
      false,
    );

    const revoked = await onboarding.revokeExceptionalAccess(
      fixtures.platformAdmin.context,
      grant.id,
      'Ticket resolved',
    );
    assert.equal(revoked.status, ExceptionalAccessStatus.REVOKED);

    const suspended = await onboarding.suspendSchool(
      fixtures.platformAdmin.context,
      fixtures.schools.schoolA.id,
      'Billing hold',
    );
    assert.equal(suspended.status, SchoolStatus.SUSPENDED);
    assert.equal(store.branches.has(fixtures.branches.schoolABranch1.id), true);
    assert.equal(
      audit.listAll().some((a) => a.action === 'EXCEPTIONAL_ACCESS_GRANTED'),
      true,
    );
  });
});
