import { SettingScope, } from '@driveflow/contracts';
import { TenantAuthorizationError } from '../tenant/tenant-context.service.js';
/**
 * Settings foundation implementing Platform -> School -> Branch override precedence.
 */
export class SettingsService {
    store;
    settings = new Map();
    constructor(store) {
        this.store = store;
    }
    makeKey(scope, schoolId, branchId, key) {
        return `${scope}::${schoolId ?? 'null'}::${branchId ?? 'null'}::${key}`;
    }
    setSetting(params) {
        const schoolId = params.schoolId ?? null;
        const branchId = params.branchId ?? null;
        if (params.scope === SettingScope.BRANCH) {
            if (!schoolId || !branchId) {
                throw new TenantAuthorizationError('Branch setting requires schoolId and branchId');
            }
            const branch = this.store.branches.get(branchId);
            if (!branch || branch.schoolId !== schoolId) {
                throw new TenantAuthorizationError('Branch does not belong to school');
            }
        }
        this.settings.set(this.makeKey(params.scope, schoolId, branchId, params.key), {
            scope: params.scope,
            schoolId,
            branchId,
            key: params.key,
            value: params.value,
            allowBranchOverride: params.allowBranchOverride ?? true,
        });
    }
    async getEffectiveSetting(params) {
        const schoolId = params.schoolId ?? null;
        const branchId = params.branchId ?? null;
        if (schoolId && branchId) {
            const branch = this.store.branches.get(branchId);
            if (!branch || branch.schoolId !== schoolId) {
                throw new TenantAuthorizationError('Cross-school branch setting lookup denied');
            }
            const branchSetting = this.settings.get(this.makeKey(SettingScope.BRANCH, schoolId, branchId, params.key));
            if (branchSetting) {
                return { value: branchSetting.value, resolvedScope: SettingScope.BRANCH };
            }
        }
        if (schoolId) {
            const schoolSetting = this.settings.get(this.makeKey(SettingScope.SCHOOL, schoolId, null, params.key));
            if (schoolSetting) {
                return { value: schoolSetting.value, resolvedScope: SettingScope.SCHOOL };
            }
        }
        const platformSetting = this.settings.get(this.makeKey(SettingScope.PLATFORM, null, null, params.key));
        if (platformSetting) {
            return { value: platformSetting.value, resolvedScope: SettingScope.PLATFORM };
        }
        return { value: null, resolvedScope: null };
    }
}
//# sourceMappingURL=settings.service.js.map