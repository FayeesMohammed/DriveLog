# DriveLog / DriveFlow — Agent Guidelines

## Architecture & Phase Rules
1. Follow the phase build order in `docs/architecture/integration-status.md`:
   `1 -> 2 (+ Phase 17 core slice) -> 3 -> 4 -> 6 -> 7 -> 8 -> 9 -> 11 (skill catalogue) -> 10 -> 15 -> 16 -> 5 -> 11 (progress) -> 12 -> 13 -> 14 -> 17 (full) -> 18 -> 19 -> 20 -> 21`.
2. **Contract-first (G-1):** Every phase delivers TypeScript interfaces, event schemas, DTOs, fake adapters for unbuilt dependencies (`PENDING_INTEGRATION` in `docs/architecture/integration-status.md`), and contract tests.
3. **Central Registries (G-2):** Update existing registries in `docs/architecture/` (`ownership-matrix.md`, `enum-registry.md`, `event-registry.md`, `integration-status.md`, `database-ownership.md`) rather than creating competing registries.
4. **Shared Contracts:** All shared enums, DTOs, `OperationContext`, event envelopes, and service ports live in `@driveflow/contracts`.
5. **Tenant Isolation:** Every school-owned entity carries `schoolId`; branch-owned entities carry `(branchId, schoolId)` with composite FK to `Branch(id, schoolId)`. Never trust client-supplied `schoolId` or `branchId` without backend verification.
6. **Raw SQL Policy (F-31):** Raw SQL is forbidden in application services. Raw SQL in migrations is permitted only for approved constraints/RLS/indexes and must be registered in `docs/architecture/database-ownership.md` and pass `pnpm run ci:check-raw-sql`.
7. **Provenance Policy (F-30):** All migratable entities registered in `docs/architecture/database-ownership.md` must include `provenance` (`NATIVE | IMPORTED`) and `migrationBatchId` (nullable), verified by `pnpm run ci:check-provenance`.
8. **PII-Safe Logging:** Never log phone numbers, emails, ID numbers, addresses, tokens, passwords, or secrets. Use structured logging with correlation IDs and automatic redaction.
