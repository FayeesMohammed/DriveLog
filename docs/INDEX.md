# DriveFlow Documentation Index (Phases 1–21)

## Documentation Directories
- **[Architecture & Central Registries](architecture/system-overview.md)** — [Ownership Matrix](architecture/ownership-matrix.md), [Database Ownership](architecture/database-ownership.md), [Enum Registry](architecture/enum-registry.md), [Event Registry](architecture/event-registry.md), [Permission Registry](architecture/permission-registry.md), [Integration Status](architecture/integration-status.md)
- **[API & Event Contracts](api/README.md)**
- **[Database Schema & Ownership](database/README.md)**
- **[Operations, Alerts & Rollback Runbooks](operations/README.md)**
- **[Legacy Migration Runbook (Phase 20)](migration/README.md)**
- **[School Onboarding Guide](onboarding/README.md)**
- **[User & Role Guides](user-guides/README.md)**
- **[Governance, AI Scope & Known Dependencies](governance/README.md)**

## Phase Map (1–21)

| Phase | Domain | Owning Module / Doc |
| --- | --- | --- |
| Phase 1 | Multi-school, branches, tenant isolation, outbox, scheduler, storage, idempotency | `@driveflow/api` (`platform`, `branch`, `events`, `scheduler`, `storage`, `idempotency`) |
| Phase 2 | Auth, sessions, MFA, OTP, RBAC, canonical permission registry, SoD, search | `@driveflow/api` (`authentication`, `roles`, `authorization`, `separation-of-duties`, `search`) |
| Phase 3 | School/branch settings, multi-shift schedule, outcome matrix, `LicenceRuleVersion` | `@driveflow/api` (`phase3-settings`) |
| Phase 4 | Courses, standalone/refresher products, `isGovernmentFee`, `dueBeforeTest`, `nextCoursePathways` | `@driveflow/api` (`phase4-courses`) |
| Phase 5 | Enquiries, public intake, follow-ups, trials, mobile signatures & admissions | `@driveflow/api` (`phase5-enquiries`) |
| Phase 6 | Student profiles, guardians (`canViewProgress`, `canReceiveUpdates`, `canMakePayments`), docs | `@driveflow/api` (`phase6-students`) |
| Phase 7 | Instructors, qualifications, shifts, urgent sick call, handover, payout agreements | `@driveflow/api` (`phase7-instructors`) |
| Phase 8 | Fleet (`hasDualControl`), `SimulatorResource`, docs, breakdowns, fines | `@driveflow/api` (`phase8-fleet`) |
| Phase 9 | Unified 6-type booking, entitlement ledger (`MIGRATION_ADJUSTMENT`), waitlists, disruptions | `@driveflow/api` (`phase9-scheduling`) |
| Phase 10 | Live 5-type execution, PINs, checklists, SOS, `CompletedWorkRecord` | `@driveflow/api` (`phase10-sessions`) |
| Phase 11 | Driving progress, versioned skill catalogue, 3-role dashboards | `@driveflow/api` (`phase11-progress`) |
| Phase 12 | Theory syllabus, multilingual question bank, mobile mock tests, Theory-Ready queue | `@driveflow/api` (`phase12-theory`) |
| Phase 13 | LL/DL licence applications, `LLValidityRecord`, 30-day wait period, pipelines | `@driveflow/api` (`phase13-licence`) |
| Phase 14 | Internal assessments, official LL/DL tests, `dueBeforeTest` gate, sole `postPassTrigger` emitter | `@driveflow/api` (`phase14-tests`) |
| Phase 15 | GST tax engine, pass-through govt fee remittance, receipts, disbursements, opening balances | `@driveflow/api` (`phase15-finance`) |
| Phase 16 | Payroll runs, fine-deduction guardrails, Phase 15 sync, self-service payslips | `@driveflow/api` (`phase16-payroll`) |
| Phase 17 | Centralized notifications, multi-channel adapters, 24h cron reminders, inbox, urgent routing | `@driveflow/api` (`phase17-notifications`) |
| Phase 18 | Role dashboards, Today/Week/Month presets, LL/DL pass rates, CSV exports & snapshots | `@driveflow/api` (`phase18-analytics`) |
| Phase 19 | AI Scope Audit (`NO_APPROVED_AI_SCOPE`) & governance gate | `docs/architecture/phase19-decision-record.json` |
| Phase 20 | Legacy migration orchestration (Preview -> Commit -> Reconcile -> Rollback) & E2E verification | `@driveflow/api` (`phase20-migration`) |
| Phase 21 | Canonical documentation index, runbooks & cross-phase consistency | `README.md`, `docs/INDEX.md` |
