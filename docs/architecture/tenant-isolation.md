# Tenant Isolation

## Defense in Depth
1. **Backend `OperationContext` Resolution (`TenantContextResolver`)**:
   - Never trusts client-supplied `schoolId` or `branchId`.
   - Verifies active `SchoolMembership` and `BranchAssignment` (or `allBranches`).
   - Propagates `schoolId`, `branchId`, `actor`, `effectivePermissions`, `source`, `correlationId`, `idempotencyKey`.
2. **Service-Layer Enforcement**:
   - `assertSchoolContext`, `assertBranchContext`, `assertPlatformContext` guard every service boundary.
   - No unrestricted fetch-by-ID for school-owned records.
3. **Prisma Data-Access Guard (`enforceTenantQueryArgs`)**:
   - Automatically injects `schoolId` filters on reads/updates/deletes/bulk ops.
   - Stamps and validates `schoolId` on creates/updates; throws `TenantIsolationError` on cross-school attempts.
4. **PostgreSQL Row-Level Security (RLS)**:
   - Transaction-scoped `SET LOCAL app.current_school_id` with explicit `app.bypass_rls` reserved for audited platform/migration paths.
5. **Raw-SQL Review (F-31)**:
   - Raw SQL is forbidden in `apps/api/src`.
   - Approved SQL in migrations must be registered in `database-ownership.md` and verified via `pnpm run ci:check-raw-sql`.
