import crypto from 'node:crypto';
import { AuditAction, PriorityClass, } from '@driveflow/contracts';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class LicenceRulesService {
    authz;
    auditLog;
    outbox;
    templates = new Map();
    versions = new Map();
    constructor(authz, auditLog, outbox) {
        this.authz = authz;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    async publishRuleVersion(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');
        const tplKey = `${ctx.schoolId}::${input.jurisdictionCode}::${input.licenceCategoryCode}`;
        let tpl = this.templates.get(tplKey);
        if (!tpl) {
            tpl = {
                id: `lrt_${crypto.randomUUID()}`,
                schoolId: ctx.schoolId,
                jurisdictionCode: input.jurisdictionCode,
                jurisdictionName: input.jurisdictionName,
                licenceCategoryCode: input.licenceCategoryCode,
            };
            this.templates.set(tplKey, tpl);
        }
        const list = this.versions.get(tpl.id) ?? [];
        const nextVersion = list.length + 1;
        const versionDto = {
            id: `lrv_${crypto.randomUUID()}`,
            templateId: tpl.id,
            schoolId: ctx.schoolId,
            jurisdictionCode: tpl.jurisdictionCode,
            jurisdictionName: tpl.jurisdictionName,
            licenceCategoryCode: tpl.licenceCategoryCode,
            minAgeYears: input.minAgeYears,
            llValidityDays: input.llValidityDays ?? 180,
            dlWaitAfterLlDays: input.dlWaitAfterLlDays ?? 30,
            dlTestWaitAfterFailDays: input.dlTestWaitAfterFailDays ?? 7,
            maxRetestAttempts: input.maxRetestAttempts ?? null,
            expiryReminderLeadDays: input.expiryReminderLeadDays ?? [30, 15, 7, 1, 0],
            waitPeriodEndNotifyDays: input.waitPeriodEndNotifyDays ?? [3, 0],
            requiredDocuments: input.requiredDocuments,
            effectiveFrom: input.effectiveFrom,
            effectiveTo: input.effectiveTo ?? null,
            version: nextVersion,
            isStarterDefault: Boolean(input.isStarterDefault),
            isReferenced: false,
            confirmedBy: input.isStarterDefault ? null : ctx.actor.userId,
            confirmedAt: input.isStarterDefault ? null : new Date().toISOString(),
        };
        list.push(versionDto);
        this.versions.set(tpl.id, list);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'LICENCE_RULE_VERSION_PUBLISHED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `licence-rule-${tpl.id}-v${nextVersion}`,
            priority: PriorityClass.NORMAL,
            producer: 'licence-rules-service',
            payload: {
                schoolId: ctx.schoolId,
                templateId: tpl.id,
                version: nextVersion,
            },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.CRITICAL_CONFIG_CHANGED,
            entityType: 'LicenceRuleVersion',
            entityId: versionDto.id,
            afterMetadata: {
                templateId: tpl.id,
                version: nextVersion,
                isStarterDefault: versionDto.isStarterDefault,
            },
        });
        return versionDto;
    }
    async confirmStarterDefaultRule(ctx, templateId, version) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');
        const list = this.versions.get(templateId);
        if (!list)
            throw new TenantAuthorizationError('Licence rule template not found');
        const idx = list.findIndex((v) => v.version === version && v.schoolId === ctx.schoolId);
        if (idx === -1)
            throw new TenantAuthorizationError('Licence rule version not found in school');
        const updated = {
            ...list[idx],
            isStarterDefault: false,
            confirmedBy: ctx.actor.userId,
            confirmedAt: new Date().toISOString(),
        };
        list[idx] = updated;
        return updated;
    }
    markReferenced(schoolId, templateId, version) {
        const list = this.versions.get(templateId);
        if (!list)
            return;
        const idx = list.findIndex((v) => v.version === version && v.schoolId === schoolId);
        if (idx !== -1) {
            list[idx] = { ...list[idx], isReferenced: true };
        }
    }
    getLatestVersion(schoolId, templateId) {
        const list = this.versions.get(templateId) ?? [];
        const scoped = list.filter((v) => v.schoolId === schoolId);
        return scoped.length > 0 ? scoped[scoped.length - 1] : null;
    }
    listVersions(schoolId, templateId) {
        return (this.versions.get(templateId) ?? []).filter((v) => v.schoolId === schoolId);
    }
    getVersionById(schoolId, versionId) {
        for (const list of this.versions.values()) {
            const hit = list.find((v) => v.schoolId === schoolId && v.id === versionId);
            if (hit)
                return hit;
        }
        return null;
    }
}
//# sourceMappingURL=licence-rules.service.js.map