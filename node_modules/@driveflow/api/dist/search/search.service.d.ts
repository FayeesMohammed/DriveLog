import { ISearchProvider, SchoolOperationContext, ScopePredicate, SearchResultItem } from '@driveflow/contracts';
import { ExponentialRateLimiter } from '../authentication/rate-limiter.service.js';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { Phase2Store } from '../users/identity-store.js';
export declare class SearchValidationError extends Error {
    constructor(message: string);
}
export declare function maskPhone(phone: string | null): string | null;
export declare class UserSearchProvider implements ISearchProvider {
    private readonly store;
    readonly type = "USER";
    readonly requiredPermission = "CAN_VIEW_USERS";
    constructor(store: Phase2Store);
    search(params: {
        ctx: SchoolOperationContext;
        query: string;
        scope: ScopePredicate;
        page: number;
        pageSize: number;
    }): Promise<{
        items: readonly SearchResultItem[];
        total: number;
    }>;
}
export declare class FederatedSearchService {
    private readonly authz;
    private readonly rateLimiter;
    private readonly providers;
    constructor(authz: AuthorizationService, rateLimiter: ExponentialRateLimiter);
    registerProvider(provider: ISearchProvider): void;
    search(ctx: SchoolOperationContext, params: {
        query: string;
        page?: number;
        pageSize?: number;
    }): Promise<{
        items: readonly SearchResultItem[];
        total: number;
    }>;
}
//# sourceMappingURL=search.service.d.ts.map