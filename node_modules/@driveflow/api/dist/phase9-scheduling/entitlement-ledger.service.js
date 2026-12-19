import crypto from 'node:crypto';
import { AuditAction, EntitlementLedgerEntryType, EntitlementTreatment, PriorityClass, Provenance, } from '@driveflow/contracts';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class EntitlementError extends Error {
    constructor(message) {
        super(message);
        this.name = 'EntitlementError';
    }
}
export class EntitlementLedgerService {
    authz;
    outcomeMatrix;
    idempotency;
    auditLog;
    outbox;
    grants = new Map();
    ledger = [];
    bookingReservations = new Map(); // bookingId -> grantId
    constructor(authz, outcomeMatrix, idempotency, auditLog, outbox) {
        this.authz = authz;
        this.outcomeMatrix = outcomeMatrix;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    recomputeGrant(g) {
        return {
            ...g,
            remainingCredits: g.totalCredits - g.reservedCredits - g.consumedCredits,
        };
    }
    async allocateFromSnapshot(ctx, params) {
        assertSchoolContext(ctx);
        const baseDate = params.asOfDate ?? new Date();
        const validUntil = new Date(baseDate.getTime() + params.validityDays * 24 * 3600 * 1000).toISOString();
        const grant = {
            id: `egr_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            studentId: params.studentId,
            enrollmentId: params.enrollmentId ?? null,
            purchaseId: params.purchaseId ?? null,
            totalCredits: params.totalCredits,
            reservedCredits: 0,
            consumedCredits: 0,
            remainingCredits: params.totalCredits,
            validUntilUtc: validUntil,
            provenance: Provenance.NATIVE,
            migrationBatchId: null,
        };
        this.grants.set(grant.id, grant);
        this.ledger.push({
            id: `ele_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            grantId: grant.id,
            studentId: params.studentId,
            bookingId: null,
            entryType: EntitlementLedgerEntryType.ALLOCATION,
            deltaCredits: params.totalCredits,
            reason: 'Initial entitlement allocation from Phase 4 snapshot',
            sourceRef: params.enrollmentId ?? params.purchaseId ?? null,
            provenance: Provenance.NATIVE,
            migrationBatchId: null,
            createdBy: ctx.actor.userId,
            createdAt: new Date().toISOString(),
        });
        return grant;
    }
    async reserveCredit(ctx, params) {
        assertSchoolContext(ctx);
        const grant = this.grants.get(params.grantId);
        if (!grant || grant.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Entitlement grant not found in school');
        }
        if (new Date(params.bookingAtUtc).getTime() > new Date(grant.validUntilUtc).getTime()) {
            throw new EntitlementError('Booking date exceeds entitlement validity window');
        }
        if (grant.remainingCredits < 1) {
            throw new EntitlementError('Insufficient remaining entitlement credits');
        }
        const updated = this.recomputeGrant({
            ...grant,
            reservedCredits: grant.reservedCredits + 1,
        });
        this.grants.set(grant.id, updated);
        this.bookingReservations.set(params.bookingId, grant.id);
        this.ledger.push({
            id: `ele_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            grantId: grant.id,
            studentId: grant.studentId,
            bookingId: params.bookingId,
            entryType: EntitlementLedgerEntryType.RESERVATION,
            deltaCredits: -1,
            reason: 'Reserved for confirmed booking',
            sourceRef: params.bookingId,
            provenance: Provenance.NATIVE,
            migrationBatchId: null,
            createdBy: ctx.actor.userId,
            createdAt: new Date().toISOString(),
        });
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'ENTITLEMENT_RESERVED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `ent-res-${params.bookingId}`,
            priority: PriorityClass.NORMAL,
            producer: 'entitlement-ledger-service',
            payload: { schoolId: ctx.schoolId, grantId: grant.id, bookingId: params.bookingId },
        });
        return updated;
    }
    async releaseReservation(ctx, bookingId, reason) {
        assertSchoolContext(ctx);
        const grantId = this.bookingReservations.get(bookingId);
        if (!grantId)
            return null;
        const grant = this.grants.get(grantId);
        if (!grant || grant.schoolId !== ctx.schoolId)
            return null;
        const updated = this.recomputeGrant({
            ...grant,
            reservedCredits: Math.max(0, grant.reservedCredits - 1),
        });
        this.grants.set(grant.id, updated);
        this.bookingReservations.delete(bookingId);
        this.ledger.push({
            id: `ele_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            grantId: grant.id,
            studentId: grant.studentId,
            bookingId,
            entryType: EntitlementLedgerEntryType.RELEASE,
            deltaCredits: 1,
            reason,
            sourceRef: bookingId,
            provenance: Provenance.NATIVE,
            migrationBatchId: null,
            createdBy: ctx.actor.userId,
            createdAt: new Date().toISOString(),
        });
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'ENTITLEMENT_RELEASED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `ent-rel-${bookingId}`,
            priority: PriorityClass.NORMAL,
            producer: 'entitlement-ledger-service',
            payload: { schoolId: ctx.schoolId, grantId: grant.id, bookingId },
        });
        return updated;
    }
    /**
     * Consumes or releases reserved credit based on Phase 10 outcome + Phase 3 outcome matrix.
     */
    async applyPhase10Outcome(ctx, bookingId, outcomeCode) {
        assertSchoolContext(ctx);
        const grantId = this.bookingReservations.get(bookingId);
        if (!grantId)
            return null;
        const grant = this.grants.get(grantId);
        if (!grant || grant.schoolId !== ctx.schoolId)
            return null;
        const matrix = this.outcomeMatrix.getActiveVersion(ctx.schoolId);
        const rule = matrix.rules.find((r) => r.outcomeCode === outcomeCode);
        const treatment = rule?.entitlementTreatment ?? EntitlementTreatment.CONSUME_FULL;
        if (treatment === EntitlementTreatment.RELEASE) {
            return this.releaseReservation(ctx, bookingId, `Outcome ${outcomeCode} released credit`);
        }
        const updated = this.recomputeGrant({
            ...grant,
            reservedCredits: Math.max(0, grant.reservedCredits - 1),
            consumedCredits: grant.consumedCredits + 1,
        });
        this.grants.set(grant.id, updated);
        this.bookingReservations.delete(bookingId);
        this.ledger.push({
            id: `ele_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            grantId: grant.id,
            studentId: grant.studentId,
            bookingId,
            entryType: EntitlementLedgerEntryType.CONSUMPTION,
            deltaCredits: -1,
            reason: `Phase 10 outcome ${outcomeCode} (${treatment})`,
            sourceRef: bookingId,
            provenance: Provenance.NATIVE,
            migrationBatchId: null,
            createdBy: ctx.actor.userId,
            createdAt: new Date().toISOString(),
        });
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'ENTITLEMENT_CONSUMED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `ent-cons-${bookingId}`,
            priority: PriorityClass.NORMAL,
            producer: 'entitlement-ledger-service',
            payload: { schoolId: ctx.schoolId, grantId: grant.id, bookingId },
        });
        return updated;
    }
    /**
     * Phase 20 Migration Adjustment Contract (F-30):
     * Imports opening balances (e.g., 20 purchased - 7 consumed = 13 remaining)
     * without fabricating historical bookings or payable instructor work.
     */
    async applyMigrationAdjustment(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_ADJUST_ENTITLEMENTS');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase9.migrationAdjustment',
            key: params.idempotencyKey,
            payload: params,
            handler: async () => {
                if (params.previouslyConsumedCredits > params.purchasedCredits) {
                    throw new EntitlementError('previouslyConsumedCredits cannot exceed purchasedCredits');
                }
                const remaining = params.purchasedCredits - params.previouslyConsumedCredits;
                const grant = {
                    id: `egr_mig_${crypto.randomUUID()}`,
                    schoolId: ctx.schoolId,
                    studentId: params.studentId,
                    enrollmentId: params.enrollmentId ?? null,
                    purchaseId: null,
                    totalCredits: params.purchasedCredits,
                    reservedCredits: 0,
                    consumedCredits: params.previouslyConsumedCredits,
                    remainingCredits: remaining,
                    validUntilUtc: params.validUntilUtc,
                    provenance: Provenance.IMPORTED,
                    migrationBatchId: params.migrationBatchId,
                };
                this.grants.set(grant.id, grant);
                this.ledger.push({
                    id: `ele_${crypto.randomUUID()}`,
                    schoolId: ctx.schoolId,
                    grantId: grant.id,
                    studentId: params.studentId,
                    bookingId: null,
                    entryType: EntitlementLedgerEntryType.MIGRATION_ADJUSTMENT,
                    deltaCredits: remaining,
                    reason: `Phase 20 opening balance migration (${params.purchasedCredits} - ${params.previouslyConsumedCredits})`,
                    sourceRef: params.sourceRef,
                    provenance: Provenance.IMPORTED,
                    migrationBatchId: params.migrationBatchId,
                    createdBy: ctx.actor.userId,
                    createdAt: new Date().toISOString(),
                });
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'MIGRATION_ENTITLEMENT_ADJUSTED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `mig-ent-${grant.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'entitlement-ledger-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        grantId: grant.id,
                        migrationBatchId: params.migrationBatchId,
                    },
                });
                await this.auditLog.record({
                    ctx,
                    action: AuditAction.DATA_MIGRATION,
                    entityType: 'EntitlementGrant',
                    entityId: grant.id,
                    afterMetadata: {
                        migrationBatchId: params.migrationBatchId,
                        remainingCredits: remaining,
                    },
                });
                return grant;
            },
        });
        return res.response;
    }
    getGrant(schoolId, grantId) {
        const g = this.grants.get(grantId);
        if (!g || g.schoolId !== schoolId)
            return null;
        return g;
    }
    getLedgerForGrant(schoolId, grantId) {
        return this.ledger.filter((e) => e.schoolId === schoolId && e.grantId === grantId);
    }
}
//# sourceMappingURL=entitlement-ledger.service.js.map