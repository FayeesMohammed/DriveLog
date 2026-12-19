# Database Ownership Classification (G-2, F-30, F-31)

## Entity Classification

| Entity / Table | Category | Owning Phase | `schoolId` | `branchId` | Composite FK / Constraint |
| --- | --- | --- | --- | --- | --- |
| `PlatformAdmin` | Platform-owned | Phase 1 | No | No | `email` unique |
| `ExceptionalAccessGrant` | Platform-owned | Phase 1 | Target ref only | No | `expiresAt > grantedAt` check |
| `User` | Platform-owned | Phase 1 | No | No | `email` unique |
| `School` | Core Tenant Root | Phase 1 | PK (`id`) | No | `code` unique |
| `Branch` | School-owned | Phase 1 | Yes | PK (`id`) | Unique `(id, schoolId)`; partial unique HQ index |
| `SchoolMembership` | School-owned | Phase 1 | Yes | No | Unique `(userId, schoolId)` |
| `BranchAssignment` | Branch-owned | Phase 1 | Yes | Yes | Composite FK `(branchId, schoolId) -> Branch(id, schoolId)` |
| `SchoolAdminInvitation` | School-owned | Phase 1 | Yes | No | `tokenHash` unique |
| `StoredFile` | School-owned (optional branch) | Phase 1 | Yes | Optional | Composite FK `(branchId, schoolId) -> Branch(id, schoolId)` |
| `IdempotencyRecord` | School-owned | Phase 1 | Yes | No | Unique `(schoolId, operation, key)` |
| `OutboxEvent` | Shared Infra | Phase 1 | Optional (platform) | Optional | Check `isPlatformEvent = true OR schoolId IS NOT NULL` |
| `ScheduledJob` | Shared Infra | Phase 1 | Optional (platform) | Optional | Unique `jobKey` |
| `Setting` | Multi-scope | Phase 1 | Optional | Optional | Composite FK `(branchId, schoolId)` + scope alignment check |
| `AuditLog` | Append-only Audit | Phase 1 | Optional | Optional | Append-only; no update/delete |
| `MigrationBatch` | School-owned | Phase 1 | Yes | No | Tracks import batches for F-30 provenance |

## Migratable Entities (F-30)

All migratable entities must include `provenance` (`NATIVE | IMPORTED`, default `NATIVE`) and `migrationBatchId` (nullable).

| Entity | Owning Phase | Status | Notes |
| --- | --- | --- | --- |
| `Booking` | Phase 8 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `Session` | Phase 9 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `OfficialTest` | Phase 14 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `Payment` | Phase 10 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `EntitlementGrant` | Phase 6 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `EntitlementLedgerEntry` | Phase 6 | `PLANNED` | Will include `provenance` & `migrationBatchId` |

## Reviewed Raw-SQL Migrations (F-31)

| Migration | Owning Phase | Table(s) | Constraint / Purpose | Reason Raw SQL Is Necessary |
| --- | --- | --- | --- | --- |
| `0001_phase1_init` | Phase 1 | `Branch`, `ExceptionalAccessGrant`, `OutboxEvent`, `Setting`, `SchoolMembership`, `StoredFile`, `IdempotencyRecord` | Partial unique HQ index (`Branch_one_hq_per_school_idx`), check constraints, and PostgreSQL RLS policies (`app.current_school_id` / `app.bypass_rls`) | Prisma schema does not natively express partial unique indexes, CHECK constraints, or PostgreSQL RLS policies |
| `0002_default_school_backfill_and_constraints` | Phase 1 | `School`, `Branch`, `AuditLog` | Idempotent default school & initial HQ branch bootstrap + migration audit entry | Idempotent SQL `ON CONFLICT DO NOTHING` seed/backfill migration |
