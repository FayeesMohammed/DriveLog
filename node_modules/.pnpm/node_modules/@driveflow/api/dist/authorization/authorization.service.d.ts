import { IAssignmentLookupPort, IAuthorizationService, IAuditLogService, IGuardianLinkLookupPort, OperationContext, ResourcePolicy, ScopePredicate } from '@driveflow/contracts';
import { Phase2Store } from '../users/identity-store.js';
export declare class ForbiddenError extends Error {
    readonly statusCode = 403;
    constructor(message: string);
}
export declare class NotFoundScopeError extends Error {
    readonly statusCode = 404;
    constructor(message: string);
}
export interface RouteAuthDeclaration {
    readonly method: string;
    readonly path: string;
    readonly isPublic: boolean;
    readonly permission?: string;
}
export declare class AuthorizationService implements IAuthorizationService {
    private readonly store;
    private readonly assignmentLookup;
    private readonly guardianLinkLookup;
    private readonly auditLog;
    private readonly policies;
    constructor(store: Phase2Store, assignmentLookup: IAssignmentLookupPort, guardianLinkLookup: IGuardianLinkLookupPort, auditLog: IAuditLogService);
    registerResourcePolicy(policy: ResourcePolicy): void;
    private resolveEffectiveGrants;
    can(ctx: OperationContext, permission: string, resource?: {
        type: string;
        data: unknown;
    }): Promise<boolean>;
    authorize(ctx: OperationContext, permission: string, resource?: {
        type: string;
        data: unknown;
    }): Promise<void>;
    scopeFilter(ctx: OperationContext, permission: string): Promise<ScopePredicate>;
}
export declare function validateRouteManifest(routes: readonly RouteAuthDeclaration[]): void;
//# sourceMappingURL=authorization.service.d.ts.map