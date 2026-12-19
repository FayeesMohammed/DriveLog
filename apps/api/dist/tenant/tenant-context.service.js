import { OperationSource, SchoolStatus, } from '@driveflow/contracts';
export class TenantAuthorizationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'TenantAuthorizationError';
    }
}
export class TenantContextResolver {
    directory;
    permissionResolver;
    constructor(directory, permissionResolver) {
        this.directory = directory;
        this.permissionResolver = permissionResolver;
    }
    async resolveContext(params) {
        if (!params.requestedSchoolId) {
            const platformAdmin = await this.directory.findPlatformAdmin(params.userId);
            if (!platformAdmin || !platformAdmin.isActive) {
                throw new TenantAuthorizationError('Platform context requires an active platform administrator');
            }
            const platformCtx = {
                schoolId: null,
                branchId: null,
                actor: {
                    userId: platformAdmin.id,
                    isSystem: false,
                    platformRole: platformAdmin.role,
                },
                effectivePermissions: ['platform:*'],
                source: OperationSource.PLATFORM,
                correlationId: params.correlationId,
                idempotencyKey: params.idempotencyKey,
                isPlatformOperation: true,
                branchRequirement: 'ABSENT',
            };
            return platformCtx;
        }
        const school = await this.directory.findSchoolById(params.requestedSchoolId);
        if (!school) {
            throw new TenantAuthorizationError('Target school does not exist');
        }
        if (school.status === SchoolStatus.SUSPENDED || school.status === SchoolStatus.ARCHIVED) {
            throw new TenantAuthorizationError(`School ${school.id} is ${school.status} and cannot initiate operational activity`);
        }
        const membership = await this.directory.findMembership(params.userId, school.id);
        if (!membership || !membership.isActive) {
            throw new TenantAuthorizationError('User does not have an active membership in the requested school');
        }
        if (params.requestedBranchId) {
            const branch = await this.directory.findBranch(school.id, params.requestedBranchId);
            if (!branch) {
                throw new TenantAuthorizationError('Requested branch does not belong to the authenticated school');
            }
            if (!membership.allBranches &&
                !membership.assignedBranchIds.includes(params.requestedBranchId)) {
                throw new TenantAuthorizationError('User is not authorized to access the requested branch');
            }
        }
        const effectivePermissions = await this.permissionResolver.resolveEffectivePermissions({
            userId: params.userId,
            membership,
        });
        return {
            schoolId: school.id,
            branchId: params.requestedBranchId ?? null,
            actor: {
                userId: params.userId,
                isSystem: false,
                schoolRole: membership.role,
            },
            effectivePermissions,
            source: OperationSource.API,
            correlationId: params.correlationId,
            idempotencyKey: params.idempotencyKey,
            isPlatformOperation: false,
            branchRequirement: params.requestedBranchId ? 'MANDATORY' : 'OPTIONAL',
        };
    }
}
export function assertSchoolContext(ctx) {
    if (ctx.isPlatformOperation || !ctx.schoolId) {
        throw new TenantAuthorizationError('Operation requires a valid school context');
    }
}
export function assertBranchContext(ctx) {
    assertSchoolContext(ctx);
    if (!ctx.branchId) {
        throw new TenantAuthorizationError('Operation requires a mandatory branch context');
    }
}
export function assertPlatformContext(ctx) {
    if (!ctx.isPlatformOperation || !ctx.actor.platformRole) {
        throw new TenantAuthorizationError('Operation requires a platform administrator context');
    }
}
//# sourceMappingURL=tenant-context.service.js.map