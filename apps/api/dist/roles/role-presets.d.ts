import { ScopeKind, SystemRoleKey } from '@driveflow/contracts';
export interface RolePresetGrant {
    readonly permissionKey: string;
    readonly scopeKind: ScopeKind;
}
export interface RolePresetDefinition {
    readonly key: SystemRoleKey;
    readonly name: string;
    readonly description: string;
    readonly isSystem: boolean;
    readonly defaultAllBranches: boolean;
    readonly grants: readonly RolePresetGrant[];
}
export declare const SYSTEM_ROLE_PRESETS: Readonly<Record<SystemRoleKey, RolePresetDefinition>>;
//# sourceMappingURL=role-presets.d.ts.map