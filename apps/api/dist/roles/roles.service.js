import crypto from 'node:crypto';
import { AccountStatus, AuditAction, BranchRestrictionMode, PERMISSION_BY_KEY, PermissionAudience, PermissionStatus, SchoolRole, ScopeKind, SystemRoleKey, } from '@driveflow/contracts';
import { TenantAuthorizationError } from '../tenant/tenant-context.service.js';
import { SYSTEM_ROLE_PRESETS } from './role-presets.js';
export class PrivilegeEscalationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'PrivilegeEscalationError';
    }
}
const SCOPE_RANK = {
    [ScopeKind.OWN]: 1,
    [ScopeKind.LINKED]: 1,
    [ScopeKind.ASSIGNED]: 2,
    [ScopeKind.BRANCH]: 3,
    [ScopeKind.SCHOOL]: 4,
};
export class RolesService {
    store;
    sessionService;
    auditLog;
    constructor(store, sessionService, auditLog) {
        this.store = store;
        this.sessionService = sessionService;
        this.auditLog = auditLog;
    }
    seedSchoolPresets(schoolId) {
        const seeded = new Map();
        for (const preset of Object.values(SYSTEM_ROLE_PRESETS)) {
            const id = `role_${schoolId}_${preset.key}`;
            const role = {
                id,
                schoolId,
                key: preset.key,
                name: preset.name,
                description: preset.description,
                isSystem: preset.isSystem,
                isActive: true,
                permissions: [...preset.grants],
                version: 1,
            };
            this.store.roles.set(id, role);
            seeded.set(preset.key, role);
        }
        return seeded;
    }
    validateCustomRolePermissions(permissions) {
        for (const p of permissions) {
            const def = PERMISSION_BY_KEY.get(p.permissionKey);
            if (!def || def.status !== PermissionStatus.ACTIVE) {
                throw new PrivilegeEscalationError(`Invalid or non-active permission: ${p.permissionKey}`);
            }
            if (def.audience === PermissionAudience.PLATFORM || def.audience === PermissionAudience.SELF_SERVICE) {
                throw new PrivilegeEscalationError(`Custom roles cannot include ${def.audience} permission: ${p.permissionKey}`);
            }
            if (!def.assignableToCustomRoles) {
                throw new PrivilegeEscalationError(`Permission ${p.permissionKey} is marked ★ and cannot be placed in custom roles`);
            }
        }
    }
    assertGrantorHoldsAll(ctx, requested) {
        const grantorGrants = this.getEffectiveGrantsForUser(ctx.schoolId, ctx.actor.userId);
        for (const req of requested) {
            const matching = grantorGrants.filter((g) => g.permissionKey === req.permissionKey);
            if (matching.length === 0) {
                throw new PrivilegeEscalationError(`Grantor does not hold permission ${req.permissionKey}`);
            }
            const maxGrantorRank = Math.max(...matching.map((m) => SCOPE_RANK[m.scopeKind]));
            if (SCOPE_RANK[req.scopeKind] > maxGrantorRank) {
                throw new PrivilegeEscalationError(`Grantor cannot grant ${req.permissionKey} at wider scope ${req.scopeKind}`);
            }
        }
    }
    getEffectiveGrantsForUser(schoolId, userId) {
        const membership = [...this.store.memberships.values()].find((m) => m.schoolId === schoolId && m.userId === userId && m.status === AccountStatus.ACTIVE);
        if (!membership)
            return [];
        const roleIds = this.store.userRoles
            .filter((ur) => ur.membershipId === membership.id && ur.schoolId === schoolId)
            .map((ur) => ur.roleId);
        const out = [];
        for (const rid of roleIds) {
            const role = this.store.roles.get(rid);
            if (role && role.isActive) {
                out.push(...role.permissions);
            }
        }
        const nowMs = Date.now();
        for (const dg of this.store.directGrants) {
            if (dg.membershipId === membership.id &&
                dg.schoolId === schoolId &&
                (!dg.expiresAtMs || dg.expiresAtMs > nowMs)) {
                out.push({ permissionKey: dg.permissionKey, scopeKind: dg.scopeKind });
            }
        }
        return out;
    }
    async createCustomRole(ctx, params) {
        this.validateCustomRolePermissions(params.permissions);
        this.assertGrantorHoldsAll(ctx, params.permissions);
        const roleId = `role_${crypto.randomUUID()}`;
        const role = {
            id: roleId,
            schoolId: ctx.schoolId,
            key: `CUSTOM_${params.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
            name: params.name,
            description: params.description,
            isSystem: false,
            isActive: true,
            permissions: [...params.permissions],
            version: 1,
        };
        this.store.roles.set(roleId, role);
        await this.auditLog.record({
            ctx,
            action: AuditAction.ROLE_UPDATED,
            entityType: 'Role',
            entityId: roleId,
            afterMetadata: { name: role.name, permissions: role.permissions.map((p) => p.permissionKey) },
        });
        return role;
    }
    async updateRolePermissions(ctx, roleId, permissions) {
        const role = this.store.roles.get(roleId);
        if (!role || role.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Role not found in school');
        }
        if (!role.isSystem) {
            this.validateCustomRolePermissions(permissions);
        }
        this.assertGrantorHoldsAll(ctx, permissions);
        const before = [...role.permissions];
        role.permissions = [...permissions];
        role.version += 1;
        const affectedMemberships = this.store.userRoles
            .filter((ur) => ur.roleId === roleId && ur.schoolId === ctx.schoolId)
            .map((ur) => this.store.memberships.get(ur.membershipId))
            .filter((m) => Boolean(m));
        for (const m of affectedMemberships) {
            this.sessionService.bumpSecurityVersion(m.userId);
        }
        await this.auditLog.record({
            ctx,
            action: AuditAction.ROLE_UPDATED,
            entityType: 'Role',
            entityId: roleId,
            beforeMetadata: { count: before.length },
            afterMetadata: { count: permissions.length, affectedHolders: affectedMemberships.length },
        });
        return { role, affectedHolders: affectedMemberships.length };
    }
    async deactivateRole(ctx, roleId) {
        const role = this.store.roles.get(roleId);
        if (!role || role.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Role not found in school');
        }
        if (role.key === SystemRoleKey.ADMIN) {
            throw new PrivilegeEscalationError('Cannot deactivate the ADMIN system role');
        }
        role.isActive = false;
        role.version += 1;
        for (const ur of this.store.userRoles) {
            if (ur.roleId === roleId && ur.schoolId === ctx.schoolId) {
                const m = this.store.memberships.get(ur.membershipId);
                if (m)
                    this.sessionService.bumpSecurityVersion(m.userId);
            }
        }
    }
    async assignRoleToMember(ctx, targetMembershipId, roleId, branchRestrictionMode = BranchRestrictionMode.ALL_BRANCHES) {
        const target = this.store.memberships.get(targetMembershipId);
        if (!target || target.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Target membership not in school');
        }
        if (target.userId === ctx.actor.userId) {
            throw new PrivilegeEscalationError('Users cannot modify their own roles');
        }
        const role = this.store.roles.get(roleId);
        if (!role || role.schoolId !== ctx.schoolId || !role.isActive) {
            throw new TenantAuthorizationError('Role not found or inactive');
        }
        this.assertGrantorHoldsAll(ctx, role.permissions);
        if (!this.store.userRoles.some((ur) => ur.membershipId === targetMembershipId && ur.roleId === roleId)) {
            this.store.userRoles.push({
                membershipId: targetMembershipId,
                schoolId: ctx.schoolId,
                roleId,
                branchRestrictionMode,
            });
        }
        this.sessionService.bumpSecurityVersion(target.userId);
        await this.auditLog.record({
            ctx,
            action: AuditAction.ACCESS_CHANGED,
            entityType: 'SchoolMembership',
            entityId: targetMembershipId,
            afterMetadata: { roleId, roleKey: role.key },
        });
    }
    async grantDirectPermission(ctx, targetMembershipId, permissionKey, scopeKind, expiresAtMs = null) {
        const target = this.store.memberships.get(targetMembershipId);
        if (!target || target.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Target membership not in school');
        }
        if (target.userId === ctx.actor.userId) {
            throw new PrivilegeEscalationError('Users cannot grant permissions to themselves');
        }
        this.assertGrantorHoldsAll(ctx, [{ permissionKey, scopeKind }]);
        this.store.directGrants.push({
            id: `dg_${crypto.randomUUID()}`,
            membershipId: targetMembershipId,
            schoolId: ctx.schoolId,
            permissionKey,
            scopeKind,
            expiresAtMs,
            grantedBy: ctx.actor.userId,
        });
        this.sessionService.bumpSecurityVersion(target.userId);
    }
    async deactivateMember(ctx, targetMembershipId) {
        const target = this.store.memberships.get(targetMembershipId);
        if (!target || target.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Target membership not in school');
        }
        if (target.userId === ctx.actor.userId) {
            throw new PrivilegeEscalationError('Users cannot change their own status');
        }
        // Last active ADMIN protection
        if (target.role === SchoolRole.SCHOOL_ADMIN) {
            const activeAdmins = [...this.store.memberships.values()].filter((m) => m.schoolId === ctx.schoolId &&
                m.role === SchoolRole.SCHOOL_ADMIN &&
                m.status === AccountStatus.ACTIVE &&
                m.id !== targetMembershipId);
            if (activeAdmins.length === 0) {
                throw new PrivilegeEscalationError('Cannot deactivate or remove the last active ADMIN of the school');
            }
        }
        target.status = AccountStatus.DEACTIVATED;
        await this.sessionService.revokeAllUserSessions(ctx, target.userId);
        await this.auditLog.record({
            ctx,
            action: AuditAction.ACCESS_CHANGED,
            entityType: 'SchoolMembership',
            entityId: targetMembershipId,
            afterMetadata: { status: AccountStatus.DEACTIVATED },
        });
    }
}
//# sourceMappingURL=roles.service.js.map