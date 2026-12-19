import { PermissionAudience, PermissionRisk, PermissionStatus, ScopeKind } from './enums.js';
export declare const ALLOWED_PERMISSION_VERBS: Set<string>;
export interface PermissionDefinition {
    readonly key: string;
    readonly displayName: string;
    readonly description: string;
    readonly module: string;
    readonly owningPhase: string;
    readonly audience: PermissionAudience;
    readonly allowedScopeKinds: readonly ScopeKind[];
    readonly risk: PermissionRisk;
    readonly sensitive: boolean;
    readonly requiresSeparationOfDuties: boolean;
    readonly assignableToCustomRoles: boolean;
    readonly status: PermissionStatus;
    readonly replacedBy: string | null;
    readonly introducedIn: string;
}
export declare const CANONICAL_PERMISSIONS: readonly PermissionDefinition[];
export interface DeprecatedPermissionEntry {
    readonly oldKey: string;
    readonly status: PermissionStatus.DEPRECATED | PermissionStatus.REMOVED;
    readonly replacedBy: string | null;
    readonly note: string;
}
export declare const DEPRECATED_AND_REMOVED_PERMISSIONS: readonly DeprecatedPermissionEntry[];
export declare const BASELINE_SELF_SERVICE_PERMISSIONS: readonly ["CAN_VIEW_OWN_PROFILE", "CAN_VIEW_NOTIFICATIONS", "CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES"];
export declare const PERMISSION_BY_KEY: Map<string, PermissionDefinition>;
export declare const DEPRECATED_BY_KEY: Map<string, DeprecatedPermissionEntry>;
//# sourceMappingURL=permission-registry.d.ts.map