import crypto from 'node:crypto';
import {
  AuditAction,
  BranchDto,
  BranchStatus,
  CreateBranchInput,
  IAuditLogService,
  IBranchService,
  IOutboxService,
  PriorityClass,
  SchoolOperationContext,
} from '@driveflow/contracts';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class BranchDependencyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BranchDependencyError';
  }
}

export class BranchService implements IBranchService {
  constructor(
    private readonly store: PlatformStore,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
    private readonly hasOperationalDependencies: (
      schoolId: string,
      branchId: string,
    ) => Promise<boolean> = async () => false,
  ) {}

  async createBranch(
    ctx: SchoolOperationContext,
    input: CreateBranchInput,
  ): Promise<BranchDto> {
    assertSchoolContext(ctx);
    const now = new Date().toISOString();
    const branchId = `branch_${crypto.randomUUID()}`;

    const branch: BranchDto = {
      id: branchId,
      schoolId: ctx.schoolId,
      name: input.name,
      isHeadquarters: Boolean(input.isHeadquarters),
      address: input.address ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      operatingHours: null,
      timezoneOverride: input.timezoneOverride ?? null,
      status: BranchStatus.ACTIVE,
      createdAt: now,
      updatedAt: now,
    };

    this.store.branches.set(branchId, branch);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'branch.created',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `branch-created-${branchId}`,
      priority: PriorityClass.NORMAL,
      producer: 'branch-service',
      payload: {
        schoolId: ctx.schoolId,
        branchId,
        name: branch.name,
      },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.BRANCH_CREATED,
      entityType: 'Branch',
      entityId: branchId,
      afterMetadata: { name: branch.name, isHeadquarters: branch.isHeadquarters },
    });

    return branch;
  }

  async listBranches(ctx: SchoolOperationContext): Promise<readonly BranchDto[]> {
    assertSchoolContext(ctx);
    const result: BranchDto[] = [];
    for (const branch of this.store.branches.values()) {
      if (branch.schoolId === ctx.schoolId) {
        result.push(branch);
      }
    }
    return result;
  }

  async getBranch(
    ctx: SchoolOperationContext,
    branchId: string,
  ): Promise<BranchDto | null> {
    assertSchoolContext(ctx);
    const branch = this.store.branches.get(branchId);
    if (!branch || branch.schoolId !== ctx.schoolId) {
      return null;
    }
    return branch;
  }

  async deactivateBranch(
    ctx: SchoolOperationContext,
    branchId: string,
  ): Promise<BranchDto> {
    assertSchoolContext(ctx);
    const branch = this.store.branches.get(branchId);
    if (!branch || branch.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Branch not found in school');
    }
    const updated: BranchDto = {
      ...branch,
      status: BranchStatus.INACTIVE,
      updatedAt: new Date().toISOString(),
    };
    this.store.branches.set(branchId, updated);
    await this.auditLog.record({
      ctx,
      action: AuditAction.BRANCH_UPDATED,
      entityType: 'Branch',
      entityId: branchId,
      beforeMetadata: { status: branch.status },
      afterMetadata: { status: updated.status },
    });
    return updated;
  }

  async deleteBranch(
    ctx: SchoolOperationContext,
    branchId: string,
  ): Promise<void> {
    assertSchoolContext(ctx);
    const branch = this.store.branches.get(branchId);
    if (!branch || branch.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Branch not found in school');
    }
    if (await this.hasOperationalDependencies(ctx.schoolId, branchId)) {
      throw new BranchDependencyError(
        'Cannot delete branch while operational records depend on it',
      );
    }
    this.store.branches.delete(branchId);
  }

  assertBranchActiveForNewActivity(
    ctx: SchoolOperationContext,
    branchId: string,
  ): BranchDto {
    assertSchoolContext(ctx);
    const branch = this.store.branches.get(branchId);
    if (!branch || branch.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Cross-school or missing branch reference');
    }
    if (branch.status !== BranchStatus.ACTIVE) {
      throw new TenantAuthorizationError(
        `Inactive branch ${branchId} cannot receive new operational activity`,
      );
    }
    return branch;
  }
}
