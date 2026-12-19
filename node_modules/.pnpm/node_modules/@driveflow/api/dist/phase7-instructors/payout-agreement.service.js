import crypto from 'node:crypto';
import { AuditAction, PriorityClass, SoDRuleKey, } from '@driveflow/contracts';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class PayoutAgreementService {
    authz;
    sod;
    auditLog;
    outbox;
    agreements = new Map(); // schoolId::instructorId -> agreementId
    versions = new Map();
    constructor(authz, sod, auditLog, outbox) {
        this.authz = authz;
        this.sod = sod;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    async publishAgreementVersion(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYOUT_AGREEMENTS');
        const key = `${ctx.schoolId}::${params.instructorId}`;
        let agreementId = this.agreements.get(key);
        if (!agreementId) {
            agreementId = `pag_${crypto.randomUUID()}`;
            this.agreements.set(key, agreementId);
        }
        const list = this.versions.get(agreementId) ?? [];
        const nextVer = list.length + 1;
        const version = {
            id: `pav_${crypto.randomUUID()}`,
            agreementId,
            schoolId: ctx.schoolId,
            instructorId: params.instructorId,
            versionNumber: nextVer,
            effectiveFrom: params.effectiveFrom,
            effectiveTo: params.effectiveTo ?? null,
            rateRules: [...params.rateRules],
            isReferencedByPayroll: false,
            createdBy: ctx.actor.userId,
            approvedBy: null,
            createdAt: new Date().toISOString(),
        };
        list.push(version);
        this.versions.set(agreementId, list);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'PAYOUT_AGREEMENT_VERSION_PUBLISHED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `payout-agr-${version.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'payout-agreement-service',
            payload: {
                schoolId: ctx.schoolId,
                instructorId: params.instructorId,
                agreementVersionId: version.id,
            },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.CRITICAL_CONFIG_CHANGED,
            entityType: 'InstructorPayoutAgreementVersion',
            entityId: version.id,
            afterMetadata: { instructorId: params.instructorId, versionNumber: nextVer },
        });
        return version;
    }
    async approveAgreementVersion(ctx, agreementId, versionNumber, concernedInstructorUserId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_APPROVE_PAYOUT_AGREEMENTS');
        const list = this.versions.get(agreementId);
        if (!list)
            throw new TenantAuthorizationError('Payout agreement not found');
        const idx = list.findIndex((v) => v.versionNumber === versionNumber && v.schoolId === ctx.schoolId);
        if (idx === -1)
            throw new TenantAuthorizationError('Payout agreement version not found');
        const ver = list[idx];
        await this.sod.assertSeparationOfDuties({
            ctx,
            ruleKey: SoDRuleKey.PAYOUT_AGREEMENT,
            initiatorId: ver.createdBy,
            approverId: ctx.actor.userId,
            concernedSubjectId: concernedInstructorUserId,
        });
        const approved = {
            ...ver,
            approvedBy: ctx.actor.userId,
        };
        list[idx] = approved;
        return approved;
    }
    getActiveVersionForInstructor(schoolId, instructorId) {
        const agreementId = this.agreements.get(`${schoolId}::${instructorId}`);
        if (!agreementId)
            return null;
        const list = this.versions.get(agreementId) ?? [];
        const approved = list.filter((v) => v.approvedBy !== null);
        return approved.length > 0 ? approved[approved.length - 1] : null;
    }
    getVersionForInstructorOnDate(schoolId, instructorId, workDateIso) {
        const agreementId = this.agreements.get(`${schoolId}::${instructorId}`);
        if (!agreementId)
            return null;
        const list = (this.versions.get(agreementId) ?? []).filter((v) => v.approvedBy !== null &&
            v.effectiveFrom <= workDateIso &&
            (!v.effectiveTo || workDateIso <= v.effectiveTo));
        return list.length > 0
            ? list.sort((a, b) => b.versionNumber - a.versionNumber)[0]
            : null;
    }
}
//# sourceMappingURL=payout-agreement.service.js.map