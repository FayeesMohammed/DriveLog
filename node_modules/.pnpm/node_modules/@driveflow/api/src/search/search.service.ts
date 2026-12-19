import {
  ISearchProvider,
  SchoolOperationContext,
  ScopePredicate,
  SearchResultItem,
} from '@driveflow/contracts';
import { ExponentialRateLimiter } from '../authentication/rate-limiter.service.js';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { Phase2Store } from '../users/identity-store.js';

export class SearchValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SearchValidationError';
  }
}

export function maskPhone(phone: string | null): string | null {
  if (!phone || phone.length < 4) return null;
  return `***${phone.slice(-4)}`;
}

export class UserSearchProvider implements ISearchProvider {
  public readonly type = 'USER';
  public readonly requiredPermission = 'CAN_VIEW_USERS';

  constructor(private readonly store: Phase2Store) {}

  async search(params: {
    ctx: SchoolOperationContext;
    query: string;
    scope: ScopePredicate;
    page: number;
    pageSize: number;
  }): Promise<{ items: readonly SearchResultItem[]; total: number }> {
    const q = params.query.toLowerCase();
    const matches: SearchResultItem[] = [];

    for (const m of this.store.memberships.values()) {
      if (m.schoolId !== params.ctx.schoolId) continue;
      if (
        params.scope.branchIds &&
        !m.allBranches &&
        !m.assignedBranchIds.some((bid) => params.scope.branchIds!.includes(bid))
      ) {
        continue;
      }
      const u = this.store.users.get(m.userId);
      if (!u) continue;
      const hit =
        u.fullName.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phoneE164 && u.phoneE164.includes(q));
      if (hit) {
        matches.push({
          type: 'USER',
          id: u.id,
          title: u.fullName,
          subtitle: m.role,
          maskedIdentifier: maskPhone(u.phoneE164),
          branchId: m.assignedBranchIds[0] ?? null,
        });
      }
    }

    const start = (params.page - 1) * params.pageSize;
    return {
      items: matches.slice(start, start + params.pageSize),
      total: matches.length,
    };
  }
}

export class FederatedSearchService {
  private readonly providers: ISearchProvider[] = [];

  constructor(
    private readonly authz: AuthorizationService,
    private readonly rateLimiter: ExponentialRateLimiter,
  ) {}

  registerProvider(provider: ISearchProvider): void {
    this.providers.push(provider);
  }

  async search(
    ctx: SchoolOperationContext,
    params: { query: string; page?: number; pageSize?: number },
  ): Promise<{ items: readonly SearchResultItem[]; total: number }> {
    this.rateLimiter.assertAllowed(`search:${ctx.schoolId}:${ctx.actor.userId}`);

    const q = params.query.trim();
    const isNumeric = /^\+?\d+$/.test(q);
    if ((isNumeric && q.length < 2) || (!isNumeric && q.length < 3)) {
      throw new SearchValidationError(
        'Search query must be at least 3 characters (or 2 for numeric prefixes)',
      );
    }

    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(Math.max(1, params.pageSize ?? 20), 25);

    const items: SearchResultItem[] = [];
    let total = 0;

    for (const provider of this.providers) {
      if (!(await this.authz.can(ctx, provider.requiredPermission))) {
        continue;
      }
      const scope = await this.authz.scopeFilter(ctx, provider.requiredPermission);
      const res = await provider.search({
        ctx,
        query: q,
        scope,
        page,
        pageSize,
      });
      items.push(...res.items);
      total += res.total;
    }

    return { items, total };
  }
}
