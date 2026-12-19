import crypto from 'node:crypto';
import {
  AuditAction,
  BranchDto,
  BranchStatus,
  CreateSchoolInput,
  CreateSchoolResult,
  ExceptionalAccessGrantDto,
  ExceptionalAccessStatus,
  GrantExceptionalAccessInput,
  IAuditLogService,
  IOutboxService,
  IPlatformAdminService,
  ISchoolOnboardingService,
  PlatformOperationContext,
  PriorityClass,
  SchoolDto,
  SchoolRole,
  SchoolStatus,
} from '@driveflow/contracts';
import {
  assertPlatformContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class OnboardingConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OnboardingConflictError';
  }
}

export interface PlatformStore {
  schools: Map<string, SchoolDto>;
  branches: Map<string, BranchDto>;
  invitations: Map<string, { id: string; schoolId: string; email: string; fullName: string; acceptedAt: string | null }>;
  memberships: Array<{ id: string; userId: string; schoolId: string; role: SchoolRole; allBranches: boolean; assignedBranchIds: string[]; isActive: boolean }>;
  exceptionalGrants: Map<string, ExceptionalAccessGrantDto>;
}

export function createInMemoryPlatformStore(): PlatformStore {
  return {
    schools: new Map(),
    branches: new Map(),
    invitations: new Map(),
    memberships: [],
    exceptionalGrants: new Map(),
  };
}

export class PlatformOnboardingService
  implements ISchoolOnboardingService, IPlatformAdminService
{
  constructor(
    private readonly store: PlatformStore,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  async createSchool(
    ctx: PlatformOperationContext,
    input: CreateSchoolInput,
  ): Promise<CreateSchoolResult> {
    assertPlatformContext(ctx);

    const normalizedCode = input.code.trim().toUpperCase();
    for (const existing of this.store.schools.values()) {
      if (existing.code.toUpperCase() === normalizedCode) {
        throw new OnboardingConflictError(
          `School code ${normalizedCode} already exists`,
        );
      }
    }

    const now = new Date().toISOString();
    const schoolId = `school_${crypto.randomUUID()}`;
    const branchId = `branch_${crypto.randomUUID()}`;
    const invitationId = `inv_${crypto.randomUUID()}`;

    const school: SchoolDto = {
      id: schoolId,
      code: normalizedCode,
      name: input.name,
      status: SchoolStatus.PENDING_SETUP,
      timezone: input.timezone || 'UTC',
      currency: input.currency || 'USD',
      locale: input.locale || 'en-US',
      createdAt: now,
      updatedAt: now,
    };

    const initialBranch: BranchDto = {
      id: branchId,
      schoolId,
      name: input.initialBranch.name,
      isHeadquarters: true,
      address: input.initialBranch.address ?? null,
      phone: input.initialBranch.phone ?? null,
      email: input.initialBranch.email ?? null,
      operatingHours: null,
      timezoneOverride: null,
      status: BranchStatus.ACTIVE,
      createdAt: now,
      updatedAt: now,
    };

    this.store.schools.set(schoolId, school);
    this.store.branches.set(branchId, initialBranch);
    this.store.invitations.set(invitationId, {
      id: invitationId,
      schoolId,
      email: input.firstAdmin.email,
      fullName: input.firstAdmin.fullName,
      acceptedAt: null,
    });

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'school.created',
      schemaVersion: 1,
      schoolId,
      branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `school-created-${schoolId}`,
      priority: PriorityClass.NORMAL,
      producer: 'platform-onboarding-service',
      payload: {
        schoolId,
        code: school.code,
        name: school.name,
        timezone: school.timezone,
      },
    });

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'branch.created',
      schemaVersion: 1,
      schoolId,
      branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `branch-created-${branchId}`,
      priority: PriorityClass.NORMAL,
      producer: 'platform-onboarding-service',
      payload: {
        schoolId,
        branchId,
        name: initialBranch.name,
      },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.SCHOOL_CREATED,
      entityType: 'School',
      entityId: schoolId,
      afterMetadata: { code: school.code, status: school.status, branchId },
    });

    return {
      school,
      initialBranch,
      adminInvitationId: invitationId,
    };
  }

  async completeFirstAdminActivation(
    ctx: PlatformOperationContext,
    invitationId: string,
    userId: string,
  ): Promise<SchoolDto> {
    assertPlatformContext(ctx);
    const inv = this.store.invitations.get(invitationId);
    if (!inv) {
      throw new Error('Invitation not found');
    }
    inv.acceptedAt = new Date().toISOString();
    this.store.memberships.push({
      id: `mem_${crypto.randomUUID()}`,
      userId,
      schoolId: inv.schoolId,
      role: SchoolRole.SCHOOL_ADMIN,
      allBranches: true,
      assignedBranchIds: [],
      isActive: true,
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.ADMIN_ASSIGNED,
      entityType: 'SchoolMembership',
      entityId: userId,
      afterMetadata: { schoolId: inv.schoolId, role: SchoolRole.SCHOOL_ADMIN },
    });

    return this.activateSchool(ctx, inv.schoolId);
  }

  async activateSchool(
    ctx: PlatformOperationContext,
    schoolId: string,
  ): Promise<SchoolDto> {
    assertPlatformContext(ctx);
    const school = this.store.schools.get(schoolId);
    if (!school) {
      throw new Error(`School ${schoolId} not found`);
    }
    const updated: SchoolDto = {
      ...school,
      status: SchoolStatus.ACTIVE,
      updatedAt: new Date().toISOString(),
    };
    this.store.schools.set(schoolId, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'school.updated',
      schemaVersion: 1,
      schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `school-activate-${schoolId}-${updated.updatedAt}`,
      priority: PriorityClass.NORMAL,
      producer: 'platform-onboarding-service',
      payload: { schoolId, status: updated.status },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.SCHOOL_ACTIVATED,
      entityType: 'School',
      entityId: schoolId,
      beforeMetadata: { status: school.status },
      afterMetadata: { status: updated.status },
    });

    return updated;
  }

  async suspendSchool(
    ctx: PlatformOperationContext,
    schoolId: string,
    reason: string,
  ): Promise<SchoolDto> {
    assertPlatformContext(ctx);
    const school = this.store.schools.get(schoolId);
    if (!school) {
      throw new Error(`School ${schoolId} not found`);
    }
    const updated: SchoolDto = {
      ...school,
      status: SchoolStatus.SUSPENDED,
      updatedAt: new Date().toISOString(),
    };
    this.store.schools.set(schoolId, updated);

    await this.auditLog.record({
      ctx,
      action: AuditAction.SCHOOL_SUSPENDED,
      entityType: 'School',
      entityId: schoolId,
      beforeMetadata: { status: school.status },
      afterMetadata: { status: updated.status },
      reason,
    });

    return updated;
  }

  async grantExceptionalAccess(
    ctx: PlatformOperationContext,
    input: GrantExceptionalAccessInput,
  ): Promise<ExceptionalAccessGrantDto> {
    assertPlatformContext(ctx);
    if (input.durationMinutes <= 0 || input.durationMinutes > 480) {
      throw new TenantAuthorizationError(
        'Exceptional access duration must be between 1 and 480 minutes',
      );
    }
    if (!this.store.schools.has(input.schoolId)) {
      throw new Error(`School ${input.schoolId} not found`);
    }

    const now = Date.now();
    const grant: ExceptionalAccessGrantDto = {
      id: `eag_${crypto.randomUUID()}`,
      platformAdminId: ctx.actor.userId,
      schoolId: input.schoolId,
      reason: input.reason,
      scope: [...input.scope],
      status: ExceptionalAccessStatus.ACTIVE,
      grantedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + input.durationMinutes * 60_000).toISOString(),
      revokedAt: null,
    };

    this.store.exceptionalGrants.set(grant.id, grant);

    await this.auditLog.record({
      ctx,
      action: AuditAction.EXCEPTIONAL_ACCESS_GRANTED,
      entityType: 'ExceptionalAccessGrant',
      entityId: grant.id,
      afterMetadata: {
        targetSchoolId: input.schoolId,
        scope: grant.scope,
        expiresAt: grant.expiresAt,
      },
      reason: input.reason,
    });

    return grant;
  }

  async revokeExceptionalAccess(
    ctx: PlatformOperationContext,
    grantId: string,
    reason: string,
  ): Promise<ExceptionalAccessGrantDto> {
    assertPlatformContext(ctx);
    const grant = this.store.exceptionalGrants.get(grantId);
    if (!grant) {
      throw new Error(`Grant ${grantId} not found`);
    }
    const revoked: ExceptionalAccessGrantDto = {
      ...grant,
      status: ExceptionalAccessStatus.REVOKED,
      revokedAt: new Date().toISOString(),
    };
    this.store.exceptionalGrants.set(grantId, revoked);

    await this.auditLog.record({
      ctx,
      action: AuditAction.EXCEPTIONAL_ACCESS_REVOKED,
      entityType: 'ExceptionalAccessGrant',
      entityId: grantId,
      afterMetadata: { status: revoked.status },
      reason,
    });

    return revoked;
  }

  async hasActiveExceptionalAccess(
    platformAdminId: string,
    schoolId: string,
    requiredScope: string,
    now: Date = new Date(),
  ): Promise<boolean> {
    for (const grant of this.store.exceptionalGrants.values()) {
      if (
        grant.platformAdminId === platformAdminId &&
        grant.schoolId === schoolId &&
        grant.status === ExceptionalAccessStatus.ACTIVE &&
        new Date(grant.expiresAt).getTime() > now.getTime() &&
        (grant.scope.includes(requiredScope) || grant.scope.includes('*'))
      ) {
        return true;
      }
    }
    return false;
  }
}
