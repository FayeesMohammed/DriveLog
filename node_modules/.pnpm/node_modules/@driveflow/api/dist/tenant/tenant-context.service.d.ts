import { BranchOperationContext, IPermissionResolverPort, ITenantContextResolver, OperationContext, PlatformOperationContext, PlatformRole, SchoolMembershipDto, SchoolOperationContext, SchoolStatus } from '@driveflow/contracts';
export declare class TenantAuthorizationError extends Error {
    constructor(message: string);
}
export interface TenantDirectoryPort {
    findPlatformAdmin(userId: string): Promise<{
        id: string;
        role: PlatformRole;
        isActive: boolean;
    } | null>;
    findSchoolById(schoolId: string): Promise<{
        id: string;
        status: SchoolStatus;
    } | null>;
    findMembership(userId: string, schoolId: string): Promise<SchoolMembershipDto | null>;
    findBranch(schoolId: string, branchId: string): Promise<{
        id: string;
        schoolId: string;
    } | null>;
}
export declare class TenantContextResolver implements ITenantContextResolver {
    private readonly directory;
    private readonly permissionResolver;
    constructor(directory: TenantDirectoryPort, permissionResolver: IPermissionResolverPort);
    resolveContext(params: {
        userId: string;
        requestedSchoolId?: string | null;
        requestedBranchId?: string | null;
        correlationId: string;
        idempotencyKey?: string;
    }): Promise<OperationContext>;
}
export declare function assertSchoolContext(ctx: OperationContext): asserts ctx is SchoolOperationContext;
export declare function assertBranchContext(ctx: OperationContext): asserts ctx is BranchOperationContext;
export declare function assertPlatformContext(ctx: OperationContext): asserts ctx is PlatformOperationContext;
//# sourceMappingURL=tenant-context.service.d.ts.map