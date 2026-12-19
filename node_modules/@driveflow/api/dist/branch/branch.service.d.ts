import { BranchDto, CreateBranchInput, IAuditLogService, IBranchService, IOutboxService, SchoolOperationContext } from '@driveflow/contracts';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class BranchDependencyError extends Error {
    constructor(message: string);
}
export declare class BranchService implements IBranchService {
    private readonly store;
    private readonly auditLog;
    private readonly outbox;
    private readonly hasOperationalDependencies;
    constructor(store: PlatformStore, auditLog: IAuditLogService, outbox: IOutboxService, hasOperationalDependencies?: (schoolId: string, branchId: string) => Promise<boolean>);
    createBranch(ctx: SchoolOperationContext, input: CreateBranchInput): Promise<BranchDto>;
    listBranches(ctx: SchoolOperationContext): Promise<readonly BranchDto[]>;
    getBranch(ctx: SchoolOperationContext, branchId: string): Promise<BranchDto | null>;
    deactivateBranch(ctx: SchoolOperationContext, branchId: string): Promise<BranchDto>;
    deleteBranch(ctx: SchoolOperationContext, branchId: string): Promise<void>;
    assertBranchActiveForNewActivity(ctx: SchoolOperationContext, branchId: string): BranchDto;
}
//# sourceMappingURL=branch.service.d.ts.map