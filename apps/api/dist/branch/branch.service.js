import crypto from 'node:crypto';
import { AuditAction, BranchStatus, PriorityClass, } from '@driveflow/contracts';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class BranchDependencyError extends Error {
    constructor(message) {
        super(message);
        this.name = 'BranchDependencyError';
    }
}
export class BranchService {
    store;
    auditLog;
    outbox;
    hasOperationalDependencies;
    constructor(store, auditLog, outbox, hasOperationalDependencies = async () => false) {
        this.store = store;
        this.auditLog = auditLog;
        this.outbox = outbox;
        this.hasOperationalDependencies = hasOperationalDependencies;
    }
    async createBranch(ctx, input) {
        assertSchoolContext(ctx);
        const now = new Date().toISOString();
        const branchId = `branch_${crypto.randomUUID()}`;
        const branch = {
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
    async listBranches(ctx) {
        assertSchoolContext(ctx);
        const result = [];
        for (const branch of this.store.branches.values()) {
            if (branch.schoolId === ctx.schoolId) {
                result.push(branch);
            }
        }
        return result;
    }
    async getBranch(ctx, branchId) {
        assertSchoolContext(ctx);
        const branch = this.store.branches.get(branchId);
        if (!branch || branch.schoolId !== ctx.schoolId) {
            return null;
        }
        return branch;
    }
    async deactivateBranch(ctx, branchId) {
        assertSchoolContext(ctx);
        const branch = this.store.branches.get(branchId);
        if (!branch || branch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Branch not found in school');
        }
        const updated = {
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
    async deleteBranch(ctx, branchId) {
        assertSchoolContext(ctx);
        const branch = this.store.branches.get(branchId);
        if (!branch || branch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Branch not found in school');
        }
        if (await this.hasOperationalDependencies(ctx.schoolId, branchId)) {
            throw new BranchDependencyError('Cannot delete branch while operational records depend on it');
        }
        this.store.branches.delete(branchId);
    }
    assertBranchActiveForNewActivity(ctx, branchId) {
        assertSchoolContext(ctx);
        const branch = this.store.branches.get(branchId);
        if (!branch || branch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Cross-school or missing branch reference');
        }
        if (branch.status !== BranchStatus.ACTIVE) {
            throw new TenantAuthorizationError(`Inactive branch ${branchId} cannot receive new operational activity`);
        }
        return branch;
    }
}
//# sourceMappingURL=branch.service.js.map