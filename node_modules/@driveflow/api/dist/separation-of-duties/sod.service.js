import crypto from 'node:crypto';
import { AuditAction, SoDRuleKey, } from '@driveflow/contracts';
export class SeparationOfDutiesError extends Error {
    constructor(message) {
        super(message);
        this.name = 'SeparationOfDutiesError';
    }
}
const NON_WAIVABLE_RULES = new Set([
    SoDRuleKey.PERMISSION_GRANT,
    SoDRuleKey.EXCEPTIONAL_ACCESS,
]);
export class SeparationOfDutiesService {
    store;
    authz;
    auditLog;
    constructor(store, authz, auditLog) {
        this.store = store;
        this.authz = authz;
        this.auditLog = auditLog;
    }
    async createWaiver(ctx, params) {
        await this.authz.authorize(ctx, 'CAN_MANAGE_SECURITY_POLICY');
        if (NON_WAIVABLE_RULES.has(params.ruleKey)) {
            throw new SeparationOfDutiesError(`SoD rule ${params.ruleKey} is mandatory and cannot be waived`);
        }
        if (!params.reason || params.reason.trim().length < 5) {
            throw new SeparationOfDutiesError('Written reason is mandatory for a SoD waiver');
        }
        const waiver = {
            id: `waiv_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            ruleKey: params.ruleKey,
            reason: params.reason.trim(),
            approvedBy: ctx.actor.userId,
            isActive: true,
            createdAt: new Date().toISOString(),
        };
        this.store.sodWaivers.set(waiver.id, waiver);
        await this.auditLog.record({
            ctx,
            action: AuditAction.SOD_WAIVER_CREATED,
            entityType: 'SoDWaiver',
            entityId: waiver.id,
            afterMetadata: { ruleKey: params.ruleKey },
            reason: waiver.reason,
        });
        return waiver;
    }
    async assertSeparationOfDuties(params) {
        const { ctx, ruleKey, initiatorId, approverId, concernedSubjectId, collectorId } = params;
        // Non-waivable payee / concerned-instructor / self-grant / exceptional-access checks
        if (ruleKey === SoDRuleKey.PAYROLL_APPROVAL &&
            concernedSubjectId &&
            approverId === concernedSubjectId) {
            throw new SeparationOfDutiesError('Payee cannot approve their own payroll even with a waiver');
        }
        if (ruleKey === SoDRuleKey.PAYOUT_AGREEMENT &&
            concernedSubjectId &&
            approverId === concernedSubjectId) {
            throw new SeparationOfDutiesError('Concerned instructor cannot approve their own payout agreement even with a waiver');
        }
        if (initiatorId !== approverId) {
            if (ruleKey === SoDRuleKey.REFUND &&
                collectorId &&
                approverId === collectorId) {
                // Check waiver for refund collector conflict
            }
            else {
                return { waived: false, waiverId: null };
            }
        }
        // Conflict detected: check if waivable and an active waiver exists
        if (NON_WAIVABLE_RULES.has(ruleKey) || !ctx.schoolId) {
            throw new SeparationOfDutiesError(`Separation of duties violation on ${ruleKey}: initiator and approver must be different`);
        }
        const activeWaiver = [...this.store.sodWaivers.values()].find((w) => w.schoolId === ctx.schoolId && w.ruleKey === ruleKey && w.isActive);
        if (!activeWaiver) {
            throw new SeparationOfDutiesError(`Separation of duties violation on ${ruleKey}: initiator and approver must be different`);
        }
        await this.auditLog.record({
            ctx,
            action: AuditAction.SOD_WAIVER_USED,
            entityType: 'SoDWaiver',
            entityId: activeWaiver.id,
            afterMetadata: { ruleKey, initiatorId, approverId },
        });
        return { waived: true, waiverId: activeWaiver.id };
    }
}
//# sourceMappingURL=sod.service.js.map