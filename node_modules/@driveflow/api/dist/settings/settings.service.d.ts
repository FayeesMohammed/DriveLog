import { ISettingsService, SettingScope } from '@driveflow/contracts';
import { PlatformStore } from '../platform/platform-admin.service.js';
/**
 * Settings foundation implementing Platform -> School -> Branch override precedence.
 */
export declare class SettingsService implements ISettingsService {
    private readonly store;
    private readonly settings;
    constructor(store: PlatformStore);
    private makeKey;
    setSetting(params: {
        scope: SettingScope;
        schoolId?: string | null;
        branchId?: string | null;
        key: string;
        value: unknown;
        allowBranchOverride?: boolean;
    }): void;
    getEffectiveSetting<T = unknown>(params: {
        key: string;
        schoolId?: string | null;
        branchId?: string | null;
    }): Promise<{
        value: T | null;
        resolvedScope: SettingScope | null;
    }>;
}
//# sourceMappingURL=settings.service.d.ts.map