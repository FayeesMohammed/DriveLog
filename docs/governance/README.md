# Governance, AI Scope & Documented Cross-Phase Dependencies

## 1. Phase 19 AI Scope Audit
- **Decision:** `NO_APPROVED_AI_SCOPE` — see [phase19-decision-record.json](../architecture/phase19-decision-record.json) and [phase19-ai-governance.md](../architecture/phase19-ai-governance.md).
- All workflows across Phases 1–20 execute 100% deterministically with zero external AI SDKs or unapproved data egress.

## 2. Documented Cross-Phase Dependency: Non-Instructor Office Staff Salary Agreements
- **Phase 7** covers **instructors only** (`InstructorProfile` and versioned `InstructorPayoutAgreement`).
- There is no dedicated HR/staff-agreement phase for non-instructor office staff (receptionists, coordinators, branch managers) in this release.
- Accordingly, `STAFF_SALARY` entries in **Phase 16** (`Phase16PayrollService.addManualStaffSalaryEntry`) and **Phase 15** (`DisbursementType.STAFF_SALARY`) use an explicitly flagged, audited manual payroll entry path rather than inventing a duplicate HR module.

## 3. Security & PII Protection
- PII-safe structured logging redacts phone numbers, emails, tokens, and secrets.
- Private documents (Phase 6, 15, 16) use tenant-scoped object keys and expiring signed URLs.
- Shared analytics snapshots (Phase 18) expose aggregate KPIs only with zero student/instructor PII.
