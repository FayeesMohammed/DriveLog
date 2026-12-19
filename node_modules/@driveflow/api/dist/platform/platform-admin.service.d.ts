import { BranchDto, CreateSchoolInput, CreateSchoolResult, ExceptionalAccessGrantDto, GrantExceptionalAccessInput, IAuditLogService, IOutboxService, IPlatformAdminService, ISchoolOnboardingService, PlatformOperationContext, SchoolDto, SchoolRole } from '@driveflow/contracts';
export declare class OnboardingConflictError extends Error {
    constructor(message: string);
}
export interface PlatformStore {
    schools: Map<string, SchoolDto>;
    branches: Map<string, BranchDto>;
    invitations: Map<string, {
        id: string;
        schoolId: string;
        email: string;
        fullName: string;
        acceptedAt: string | null;
    }>;
    memberships: Array<{
        id: string;
        userId: string;
        schoolId: string;
        role: SchoolRole;
        allBranches: boolean;
        assignedBranchIds: string[];
        isActive: boolean;
    }>;
    exceptionalGrants: Map<string, ExceptionalAccessGrantDto>;
}
export declare function createInMemoryPlatformStore(): PlatformStore;
export declare class PlatformOnboardingService implements ISchoolOnboardingService, IPlatformAdminService {
    private readonly store;
    private readonly auditLog;
    private readonly outbox;
    constructor(store: PlatformStore, auditLog: IAuditLogService, outbox: IOutboxService);
    createSchool(ctx: PlatformOperationContext, input: CreateSchoolInput): Promise<CreateSchoolResult>;
    completeFirstAdminActivation(ctx: PlatformOperationContext, invitationId: string, userId: string): Promise<SchoolDto>;
    activateSchool(ctx: PlatformOperationContext, schoolId: string): Promise<SchoolDto>;
    suspendSchool(ctx: PlatformOperationContext, schoolId: string, reason: string): Promise<SchoolDto>;
    grantExceptionalAccess(ctx: PlatformOperationContext, input: GrantExceptionalAccessInput): Promise<ExceptionalAccessGrantDto>;
    revokeExceptionalAccess(ctx: PlatformOperationContext, grantId: string, reason: string): Promise<ExceptionalAccessGrantDto>;
    hasActiveExceptionalAccess(platformAdminId: string, schoolId: string, requiredScope: string, now?: Date): Promise<boolean>;
}
//# sourceMappingURL=platform-admin.service.d.ts.map