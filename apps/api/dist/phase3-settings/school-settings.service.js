import crypto from 'node:crypto';
import { AuditAction, PriorityClass, SETTING_DEF_BY_KEY, PHASE3_SETTING_DEFINITIONS, } from '@driveflow/contracts';
import { assertBranchContext, assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class SettingsValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'SettingsValidationError';
    }
}
export class SchoolSettingsService {
    platformStore;
    authz;
    auditLog;
    outbox;
    schoolSettings = new Map();
    branchOverrides = new Map();
    constructor(platformStore, authz, auditLog, outbox) {
        this.platformStore = platformStore;
        this.authz = authz;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    validateSettingValue(key, value) {
        const def = SETTING_DEF_BY_KEY.get(key);
        if (!def) {
            throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
        }
        if (key === 'reviewRequestUrl' && value !== null) {
            if (typeof value !== 'string' || !value.startsWith('https://')) {
                throw new SettingsValidationError('reviewRequestUrl must be a valid HTTPS URL or null');
            }
        }
        if (key === 'schoolTimezone' && typeof value === 'string') {
            try {
                Intl.DateTimeFormat('en-US', { timeZone: value });
            }
            catch {
                throw new SettingsValidationError(`Invalid IANA timezone: ${value}`);
            }
        }
    }
    async updateSchoolSettings(ctx, updates) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');
        let map = this.schoolSettings.get(ctx.schoolId);
        if (!map) {
            map = new Map();
            this.schoolSettings.set(ctx.schoolId, map);
        }
        const now = new Date().toISOString();
        const keys = Object.keys(updates);
        for (const key of keys) {
            const val = updates[key];
            this.validateSettingValue(key, val);
            const prev = map.get(key);
            map.set(key, {
                key,
                value: val,
                version: (prev?.version ?? 0) + 1,
                updatedAt: now,
                isStarterDefault: false,
                confirmedBy: ctx.actor.userId,
                confirmedAt: now,
            });
        }
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'SCHOOL_SETTINGS_UPDATED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            correlationId: ctx.correlationId,
            idempotencyKey: `school-settings-${ctx.schoolId}-${crypto.randomUUID()}`,
            priority: PriorityClass.NORMAL,
            producer: 'school-settings-service',
            payload: { schoolId: ctx.schoolId, keys },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.CRITICAL_CONFIG_CHANGED,
            entityType: 'SchoolSetting',
            entityId: ctx.schoolId,
            afterMetadata: { keys },
        });
        return keys.map((k) => this.resolveSetting(ctx.schoolId, k, null));
    }
    async setBranchOverride(ctx, updates) {
        assertBranchContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');
        const branch = this.platformStore.branches.get(ctx.branchId);
        if (!branch || branch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Branch does not belong to school');
        }
        const compositeKey = `${ctx.schoolId}::${ctx.branchId}`;
        let map = this.branchOverrides.get(compositeKey);
        if (!map) {
            map = new Map();
            this.branchOverrides.set(compositeKey, map);
        }
        const now = new Date().toISOString();
        const keys = Object.keys(updates);
        for (const key of keys) {
            const def = SETTING_DEF_BY_KEY.get(key);
            if (!def) {
                throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
            }
            if (!def.allowBranchOverride) {
                throw new SettingsValidationError(`Setting '${key}' does not allow branch-level overrides`);
            }
            const val = updates[key];
            this.validateSettingValue(key, val);
            const prev = map.get(key);
            map.set(key, {
                key,
                value: val,
                version: (prev?.version ?? 0) + 1,
                updatedAt: now,
            });
        }
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'BRANCH_SETTINGS_OVERRIDDEN',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: ctx.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `branch-settings-${ctx.branchId}-${crypto.randomUUID()}`,
            priority: PriorityClass.NORMAL,
            producer: 'school-settings-service',
            payload: { schoolId: ctx.schoolId, branchId: ctx.branchId, keys },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.CRITICAL_CONFIG_CHANGED,
            entityType: 'BranchSettingOverride',
            entityId: ctx.branchId,
            afterMetadata: { keys },
        });
        return keys.map((k) => this.resolveSetting(ctx.schoolId, k, ctx.branchId));
    }
    resolveSetting(schoolId, key, branchId = null) {
        const def = SETTING_DEF_BY_KEY.get(key);
        if (!def) {
            throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
        }
        if (branchId) {
            const branch = this.platformStore.branches.get(branchId);
            if (!branch || branch.schoolId !== schoolId) {
                throw new TenantAuthorizationError('Cross-school branch setting lookup denied');
            }
            if (def.allowBranchOverride) {
                const branchMap = this.branchOverrides.get(`${schoolId}::${branchId}`);
                const ov = branchMap?.get(key);
                if (ov) {
                    return {
                        key,
                        value: ov.value,
                        scope: 'BRANCH',
                        version: ov.version,
                        updatedAt: ov.updatedAt,
                        isStarterDefault: false,
                        confirmBeforeGoingLive: false,
                    };
                }
            }
        }
        const schoolEntry = this.schoolSettings.get(schoolId)?.get(key);
        if (schoolEntry) {
            return {
                key,
                value: schoolEntry.value,
                scope: 'SCHOOL',
                version: schoolEntry.version,
                updatedAt: schoolEntry.updatedAt,
                isStarterDefault: schoolEntry.isStarterDefault,
                confirmBeforeGoingLive: schoolEntry.isStarterDefault && def.isStarterDefaultLegalConfirm,
            };
        }
        // Special rule: rescheduleCutoffMinutes defaults to cancellationCutoffMinutes if unset
        if (key === 'rescheduleCutoffMinutes') {
            const cancelResolved = this.resolveSetting(schoolId, 'cancellationCutoffMinutes', branchId);
            return {
                key,
                value: cancelResolved.value,
                scope: cancelResolved.scope,
                version: cancelResolved.version,
                updatedAt: cancelResolved.updatedAt,
                isStarterDefault: cancelResolved.isStarterDefault,
                confirmBeforeGoingLive: false,
            };
        }
        return {
            key,
            value: def.starterDefault,
            scope: 'STARTER_DEFAULT',
            version: 0,
            updatedAt: '1970-01-01T00:00:00.000Z',
            isStarterDefault: true,
            confirmBeforeGoingLive: def.isStarterDefaultLegalConfirm,
        };
    }
    resolveAll(schoolId, branchId = null) {
        return PHASE3_SETTING_DEFINITIONS.map((d) => this.resolveSetting(schoolId, d.key, branchId));
    }
}
//# sourceMappingURL=school-settings.service.js.map