import { SchoolOperationContext } from '@driveflow/contracts';
export declare const SCHOOL_OWNED_MODELS: Set<string>;
export declare class TenantIsolationError extends Error {
    constructor(message: string);
}
export interface TenantScopedArgs {
    where?: Record<string, unknown>;
    data?: Record<string, unknown> | Array<Record<string, unknown>>;
}
/**
 * Enforces schoolId scoping on Prisma-style operations for school-owned models.
 * Blocks cross-school reads, creates, updates, deletes, bulk ops, and nested writes.
 */
export declare function enforceTenantQueryArgs(model: string, operation: string, args: TenantScopedArgs, ctx: SchoolOperationContext): TenantScopedArgs;
//# sourceMappingURL=tenant-prisma.d.ts.map