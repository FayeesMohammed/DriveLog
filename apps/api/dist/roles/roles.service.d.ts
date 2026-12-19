import { BranchRestrictionMode, IAuditLogService, SchoolOperationContext, ScopeKind, SystemRoleKey } from '@driveflow/contracts';
import { SessionService } from '../sessions/session.service.js';
import { Phase2Store, StoredRole, StoredRolePermission } from '../users/identity-store.js';
export declare class PrivilegeEscalationError extends Error {
    constructor(message: string);
}
export declare class RolesService {
    private readonly store;
    private readonly sessionService;
    private readonly auditLog;
    constructor(store: Phase2Store, sessionService: SessionService, auditLog: IAuditLogService);
    seedSchoolPresets(schoolId: string): Map<SystemRoleKey, StoredRole>;
    private validateCustomRolePermissions;
    private assertGrantorHoldsAll;
    getEffectiveGrantsForUser(schoolId: string, userId: string): StoredRolePermission[];
    createCustomRole(ctx: SchoolOperationContext, params: {
        name: string;
        description: string;
        permissions: StoredRolePermission[];
    }): Promise<StoredRole>;
    updateRolePermissions(ctx: SchoolOperationContext, roleId: string, permissions: StoredRolePermission[]): Promise<{
        role: StoredRole;
        affectedHolders: number;
    }>;
    deactivateRole(ctx: SchoolOperationContext, roleId: string): Promise<void>;
    assignRoleToMember(ctx: SchoolOperationContext, targetMembershipId: string, roleId: string, branchRestrictionMode?: BranchRestrictionMode): Promise<void>;
    grantDirectPermission(ctx: SchoolOperationContext, targetMembershipId: string, permissionKey: string, scopeKind: ScopeKind, expiresAtMs?: number | null): Promise<void>;
    deactivateMember(ctx: SchoolOperationContext, targetMembershipId: string): Promise<void>;
}
//# sourceMappingURL=roles.service.d.ts.map