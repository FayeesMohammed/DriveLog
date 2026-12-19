# Legacy Data Migration & Opening Balance Runbook (Phase 20)

All legacy data enters through `Phase20MigrationService` using owning-phase contracts (zero raw SQL shadow writes):

1. **Stage & Dry-Run Preview (`stageAndPreviewBatch`):** Validates `branchId`, duplicate `legacyRef`, non-negative balances/credits, and missing `HAS_LL` dates (flagging `DATE_REQUIRES_VERIFICATION`). Zero operational writes occur.
2. **Idempotent Commit (`commitBatch`):**
   - **Phase 6 (`StudentProfileService`):** Creates student profiles preserving `existingLicenceStatus` (`NONE` | `HAS_LL` | `HAS_DL`).
   - **Phase 13 (`onboardExistingLlValidity`):** Onboards `HAS_LL` students directly into `LLValidityRecord` without creating fake LL applications.
   - **Phase 9 (`applyMigrationAdjustment`):** Seeds remaining lesson credits via `MIGRATION_ADJUSTMENT`.
   - **Phase 15 (`importOpeningBalance`):** Seeds `OpeningBalanceMigrationRecord` receivables, pending govt fees, and advance credits without polluting operating revenue.
3. **Reconciliation & Rollback:** `MigrationReconciliationDto` verifies source vs. imported parity (`balanced: true`); `rollbackBatch` reverses committed batches cleanly.
