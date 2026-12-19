# Database Schema & Single-Owner Table Matrix

- **Canonical Schema:** `packages/db/prisma/schema.prisma`
- **Single-Owner Table Matrix & RLS Registry:** See [database-ownership.md](../architecture/database-ownership.md) and [ownership-matrix.md](../architecture/ownership-matrix.md).
- **Zero Duplicate Tables:**
  - `Branch` (Phase 1), `LicenceRuleVersion` (Phase 3), `InstructorShift` / availability (Phase 7), `InternalDrivingAssessment` (Phase 14), and `Invoice` / `Payment` / `Disbursement` (Phase 15) each have a single owning phase.
- **Append-Only Ledgers:** `AuditLog`, `EntitlementLedgerEntry`, `DrivingSkillAssessment`, `LicenceStatusHistory`, `PaymentAllocation`, `CreditNote`, and `PayrollLineItem` are immutable once finalized.
- **Raw SQL & Provenance Policy:** All migrations (`0001`–`0020`) must pass `pnpm run ci:check-raw-sql` and `pnpm run ci:check-provenance`.
