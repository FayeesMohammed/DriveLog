import { OperationSource, PlatformRole, SchoolRole } from './enums.js';
export type BranchContextRequirement = 'MANDATORY' | 'OPTIONAL' | 'ABSENT';
export interface OperationActor {
    readonly userId: string;
    readonly isSystem: boolean;
    readonly platformRole?: PlatformRole;
    readonly schoolRole?: SchoolRole;
}
/**
 * Shared OperationContext propagated across API, services, DB transactions,
 * outbox events, background jobs, scheduled jobs, and audit records.
 */
export interface OperationContext {
    readonly schoolId: string | null;
    readonly branchId?: string | null;
    readonly actor: OperationActor;
    readonly effectivePermissions: readonly string[];
    readonly source: OperationSource;
    readonly correlationId: string;
    readonly idempotencyKey?: string;
    readonly isPlatformOperation: boolean;
    readonly branchRequirement: BranchContextRequirement;
}
export interface SchoolOperationContext extends OperationContext {
    readonly schoolId: string;
    readonly isPlatformOperation: false;
}
export interface BranchOperationContext extends SchoolOperationContext {
    readonly branchId: string;
    readonly branchRequirement: 'MANDATORY';
}
export interface PlatformOperationContext extends OperationContext {
    readonly schoolId: null;
    readonly branchId?: null;
    readonly isPlatformOperation: true;
    readonly branchRequirement: 'ABSENT';
}
//# sourceMappingURL=context.d.ts.map