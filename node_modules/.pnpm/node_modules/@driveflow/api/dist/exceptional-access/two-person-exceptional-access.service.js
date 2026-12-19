import crypto from 'node:crypto';
import { AuditAction, PriorityClass, } from '@driveflow/contracts';
import { assertPlatformContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class TwoPersonExceptionalAccessService {
    store;
    outbox;
    auditLog;
    constructor(store, outbox, auditLog) {
        this.store = store;
        this.outbox = outbox;
        this.auditLog = auditLog;
    }
    async requestGrant(ctx, params) {
        assertPlatformContext(ctx);
        if (params.durationHours <= 0 || params.durationHours > 24) {
            throw new TenantAuthorizationError('Exceptional access duration cannot exceed 24 hours');
        }
        const nowMs = params.nowMs ?? Date.now();
        const grant = {
            id: `eag2_${crypto.randomUUID()}`,
            requestedByAdminId: ctx.actor.userId,
            approvedByAdminId: null,
            schoolId: params.schoolId,
            reason: params.reason,
            dataClasses: [...params.dataClasses],
            isReadOnly: true,
            status: 'PENDING_APPROVAL',
            requestedAtMs: nowMs,
            approvedAtMs: null,
            expiresAtMs: nowMs + params.durationHours * 3600_000,
            revokedAtMs: null,
        };
        this.store.exceptionalGrants.set(grant.id, grant);
        await this.auditLog.record({
            ctx,
            action: AuditAction.EXCEPTIONAL_ACCESS_REQUESTED,
            entityType: 'ExceptionalAccessGrant',
            entityId: grant.id,
            afterMetadata: {
                schoolId: params.schoolId,
                dataClasses: grant.dataClasses,
                isReadOnly: true,
            },
            reason: params.reason,
        });
        return grant;
    }
    async approveGrant(ctx, grantId, nowMs = Date.now()) {
        assertPlatformContext(ctx);
        const grant = this.store.exceptionalGrants.get(grantId);
        if (!grant) {
            throw new Error(`Grant ${grantId} not found`);
        }
        if (grant.requestedByAdminId === ctx.actor.userId) {
            throw new TenantAuthorizationError('Two-person approval is mandatory: requester cannot approve their own exceptional access grant');
        }
        if (grant.status !== 'PENDING_APPROVAL') {
            throw new TenantAuthorizationError(`Grant is ${grant.status}`);
        }
        grant.approvedByAdminId = ctx.actor.userId;
        grant.approvedAtMs = nowMs;
        grant.status = 'ACTIVE';
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'exceptional_access.granted',
            schemaVersion: 1,
            schoolId: grant.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `eag-approved-${grant.id}`,
            priority: PriorityClass.CRITICAL,
            producer: 'exceptional-access-service',
            payload: {
                grantId: grant.id,
                schoolId: grant.schoolId,
                expiresAt: new Date(grant.expiresAtMs).toISOString(),
            },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.EXCEPTIONAL_ACCESS_APPROVED,
            entityType: 'ExceptionalAccessGrant',
            entityId: grant.id,
            afterMetadata: { schoolId: grant.schoolId, approvedBy: ctx.actor.userId },
        });
        return grant;
    }
    hasActiveAccess(platformAdminId, schoolId, dataClass, nowMs = Date.now()) {
        for (const g of this.store.exceptionalGrants.values()) {
            if (g.requestedByAdminId === platformAdminId &&
                g.schoolId === schoolId &&
                g.status === 'ACTIVE' &&
                g.approvedByAdminId !== null &&
                g.expiresAtMs > nowMs &&
                g.dataClasses.includes(dataClass)) {
                return true;
            }
        }
        return false;
    }
}
//# sourceMappingURL=two-person-exceptional-access.service.js.map