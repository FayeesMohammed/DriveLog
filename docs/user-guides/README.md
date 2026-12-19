# User & Role Quickstart Guides

Existing detailed guides are preserved in this directory:
- **[Admin Guide](admin-guide.md)** — School/branch setup, RBAC, finance, payroll approvals, and analytics snapshots.
- **[Instructor Guide](instructor-guide.md)** — Shifts, urgent same-day sick calls, live session PINs/checklists, driving progress, internal assessments, and self-service payslips (`CAN_VIEW_OWN_PAYSLIP`).
- **[Office Staff Guide](office-staff-guide.md)** — Enquiries, trials, mobile signature admissions, LL/DL pipelines, GST receipts, and waitlist/disruption reassignment.

## Student & Guardian Self-Service
- **Students:** Book/reschedule lessons, take mobile mock tests, view driving progress & official test schedules, pay invoices, and manage notification preferences.
- **Guardians (`PARENT`):** Access is strictly gated per student by Phase 6 `GuardianLinkFlag`s (`VIEW_TRAINING` / `canViewProgress`, `RECEIVE_NOTIFICATIONS` / `canReceiveUpdates`, `VIEW_FINANCIALS` / `canMakePayments`).
