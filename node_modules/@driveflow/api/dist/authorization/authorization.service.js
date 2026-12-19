import { AccountStatus, AuditAction, BASELINE_SELF_SERVICE_PERMISSIONS, BranchRestrictionMode, GuardianLinkFlag, PERMISSION_BY_KEY, PermissionAudience, ProfileType, ScopeKind, } from '@driveflow/contracts';
import { TenantAuthorizationError } from '../tenant/tenant-context.service.js';
export class ForbiddenError extends Error {
    statusCode = 403;
    constructor(message) {
        super(message);
        this.name = 'ForbiddenError';
    }
}
export class NotFoundScopeError extends Error {
    statusCode = 404;
    constructor(message) {
        super(message);
        this.name = 'NotFoundScopeError';
    }
}
export class AuthorizationService {
    store;
    assignmentLookup;
    guardianLinkLookup;
    auditLog;
    policies = new Map();
    constructor(store, assignmentLookup, guardianLinkLookup, auditLog) {
        this.store = store;
        this.assignmentLookup = assignmentLookup;
        this.guardianLinkLookup = guardianLinkLookup;
        this.auditLog = auditLog;
    }
    registerResourcePolicy(policy) {
        this.policies.set(policy.resourceType, policy);
    }
    resolveEffectiveGrants(ctx) {
        const membership = [...this.store.memberships.values()].find((m) => m.schoolId === ctx.schoolId && m.userId === ctx.actor.userId && m.status === AccountStatus.ACTIVE);
        if (!membership)
            return [];
        const grants = [];
        // Implicit baseline self-service grants for every active school user
        for (const key of BASELINE_SELF_SERVICE_PERMISSIONS) {
            grants.push({
                permission: key,
                scopeKind: ScopeKind.OWN,
                branchRestriction: BranchRestrictionMode.ALL_BRANCHES,
                allowedBranchIds: [],
                source: 'BASELINE',
            });
        }
        for (const ur of this.store.userRoles) {
            if (ur.membershipId !== membership.id || ur.schoolId !== ctx.schoolId)
                continue;
            const role = this.store.roles.get(ur.roleId);
            if (!role || !role.isActive)
                continue;
            for (const rp of role.permissions) {
                grants.push({
                    permission: rp.permissionKey,
                    scopeKind: rp.scopeKind,
                    branchRestriction: membership.allBranches
                        ? BranchRestrictionMode.ALL_BRANCHES
                        : ur.branchRestrictionMode,
                    allowedBranchIds: membership.assignedBranchIds,
                    source: 'ROLE',
                });
            }
        }
        const nowMs = Date.now();
        for (const dg of this.store.directGrants) {
            if (dg.membershipId === membership.id &&
                dg.schoolId === ctx.schoolId &&
                (!dg.expiresAtMs || dg.expiresAtMs > nowMs)) {
                grants.push({
                    permission: dg.permissionKey,
                    scopeKind: dg.scopeKind,
                    branchRestriction: membership.allBranches
                        ? BranchRestrictionMode.ALL_BRANCHES
                        : BranchRestrictionMode.SELECTED,
                    allowedBranchIds: membership.assignedBranchIds,
                    source: 'DIRECT_GRANT',
                });
            }
        }
        return grants;
    }
    async can(ctx, permission, resource) {
        const def = PERMISSION_BY_KEY.get(permission);
        if (!def)
            return false;
        if (ctx.isPlatformOperation) {
            if (def.audience !== PermissionAudience.PLATFORM)
                return false;
            return ctx.effectivePermissions.includes(permission);
        }
        if (def.audience === PermissionAudience.PLATFORM) {
            return false;
        }
        const schoolCtx = ctx;
        const grants = this.resolveEffectiveGrants(schoolCtx);
        const matching = grants.filter((g) => g.permission === permission);
        if (matching.length === 0)
            return false;
        if (resource) {
            const policy = this.policies.get(resource.type);
            if (policy) {
                return policy.authorize(ctx, permission, resource.data);
            }
        }
        return true;
    }
    async authorize(ctx, permission, resource) {
        const allowed = await this.can(ctx, permission, resource);
        if (!allowed) {
            const def = PERMISSION_BY_KEY.get(permission);
            if (def?.sensitive) {
                await this.auditLog.record({
                    ctx,
                    action: AuditAction.AUTHORIZATION_DENIED_SENSITIVE,
                    entityType: resource?.type ?? 'Permission',
                    entityId: permission,
                });
            }
            throw new ForbiddenError(`Missing required permission: ${permission}`);
        }
    }
    async scopeFilter(ctx, permission) {
        if (ctx.isPlatformOperation || !ctx.schoolId) {
            throw new TenantAuthorizationError('scopeFilter requires a school context');
        }
        const schoolCtx = ctx;
        const grants = this.resolveEffectiveGrants(schoolCtx).filter((g) => g.permission === permission);
        if (grants.length === 0) {
            throw new ForbiddenError(`Missing required permission: ${permission}`);
        }
        // Prefer widest scope among grants
        const hasSchool = grants.find((g) => g.scopeKind === ScopeKind.SCHOOL);
        if (hasSchool) {
            return {
                schoolId: schoolCtx.schoolId,
                scopeKind: ScopeKind.SCHOOL,
                branchIds: hasSchool.branchRestriction === BranchRestrictionMode.ALL_BRANCHES
                    ? null
                    : hasSchool.allowedBranchIds,
            };
        }
        const hasBranch = grants.find((g) => g.scopeKind === ScopeKind.BRANCH);
        if (hasBranch) {
            return {
                schoolId: schoolCtx.schoolId,
                scopeKind: ScopeKind.BRANCH,
                branchIds: hasBranch.branchRestriction === BranchRestrictionMode.ALL_BRANCHES
                    ? null
                    : hasBranch.allowedBranchIds,
            };
        }
        const hasAssigned = grants.find((g) => g.scopeKind === ScopeKind.ASSIGNED);
        if (hasAssigned) {
            const assignedStudentIds = await this.assignmentLookup.getAssignedStudentIds({
                schoolId: schoolCtx.schoolId,
                instructorUserId: schoolCtx.actor.userId,
            });
            return {
                schoolId: schoolCtx.schoolId,
                scopeKind: ScopeKind.ASSIGNED,
                branchIds: null,
                assignedStudentIds,
            };
        }
        const hasLinked = grants.find((g) => g.scopeKind === ScopeKind.LINKED);
        if (hasLinked) {
            const links = await this.guardianLinkLookup.getLinkedStudents({
                schoolId: schoolCtx.schoolId,
                guardianUserId: schoolCtx.actor.userId,
                requiredFlag: GuardianLinkFlag.VIEW_TRAINING,
            });
            return {
                schoolId: schoolCtx.schoolId,
                scopeKind: ScopeKind.LINKED,
                branchIds: null,
                linkedStudentIds: links.map((l) => l.studentId),
            };
        }
        const ownLink = this.store.profileLinks.find((l) => l.schoolId === schoolCtx.schoolId &&
            l.userId === schoolCtx.actor.userId &&
            (l.profileType === ProfileType.STUDENT || l.profileType === ProfileType.INSTRUCTOR));
        return {
            schoolId: schoolCtx.schoolId,
            scopeKind: ScopeKind.OWN,
            branchIds: null,
            ownProfileId: ownLink?.profileId ?? null,
        };
    }
}
export function validateRouteManifest(routes) {
    for (const r of routes) {
        if (!r.isPublic && !r.permission) {
            throw new Error(`Route ${r.method} ${r.path} has no @Authorize permission and is not @Public`);
        }
        if (r.permission && !PERMISSION_BY_KEY.has(r.permission)) {
            throw new Error(`Route ${r.method} ${r.path} references unregistered permission ${r.permission}`);
        }
    }
}
//# sourceMappingURL=authorization.service.js.map