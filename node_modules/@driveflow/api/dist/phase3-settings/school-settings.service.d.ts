import { BranchOperationContext, IAuditLogService, IOutboxService, ResolvedSetting, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class SettingsValidationError extends Error {
    constructor(message: string);
}
export declare class SchoolSettingsService {
    private readonly platformStore;
    private readonly authz;
    private readonly auditLog;
    private readonly outbox;
    private readonly schoolSettings;
    private readonly branchOverrides;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateSettingValue;
    updateSchoolSettings(ctx: SchoolOperationContext, updates: Record<string, unknown>): Promise<ResolvedSetting[]>;
    setBranchOverride(ctx: BranchOperationContext, updates: Record<string, unknown>): Promise<ResolvedSetting[]>;
    resolveSetting<T = unknown>(schoolId: string, key: string, branchId?: string | null): ResolvedSetting<T>;
    resolveAll(schoolId: string, branchId?: string | null): ResolvedSetting[];
}
//# sourceMappingURL=school-settings.service.d.ts.map