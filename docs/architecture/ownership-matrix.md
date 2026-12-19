# Ownership Matrix (G-2)

| Domain / Capability | Owning Phase | Authoritative Service / Package | Notes |
| --- | --- | --- | --- |
| Multi-School & Branch Core | Phase 1 | `@driveflow/api` (`PlatformOnboardingService`, `BranchService`) | Hierarchy: Platform -> School -> Branch |
| Platform Administration & Exceptional Access | Phase 1 | `@driveflow/api` (`PlatformOnboardingService`) | Separate from `SCHOOL_ADMIN` |
| Tenant Context & `OperationContext` | Phase 1 | `@driveflow/contracts`, `@driveflow/api` (`TenantContextResolver`) | Propagated across API, DB, events, jobs |
| Shared Contracts & Enums | Phase 1 | `@driveflow/contracts` | Single source of truth |
| Transactional Outbox & Priority Lanes | Phase 1 | `@driveflow/api` (`TransactionalOutboxService`) | `CRITICAL`, `NORMAL`, `LOW` |
| Scheduled Jobs & Reminder Contracts | Phase 1 | `@driveflow/api` (`SchedulerService`) | `reminder.schedule`, `reminder.cancel` |
| Private File Storage | Phase 1 | `@driveflow/api` (`PrivateFileStorageService`) | School-scoped keys & signed URLs |
| Idempotency Framework | Phase 1 | `@driveflow/api` (`IdempotencyService`) | Scoped by `(schoolId, operation, key)` |
| Audit Logging | Phase 1 | `@driveflow/api` (`InMemoryAuditLogService`) | Append-only, PII-scrubbed |
| PII-Safe Logging | Phase 1 | `@driveflow/api` (`PiiSafeLogger`) | Automatic redaction & correlation IDs |
| Offline Request Queue | Phase 1 | `@driveflow/web` (`OfflineRequestQueue`) | `PENDING_LOCAL`, `CONFIRMED`, `FAILED` |
| Permissions & RBAC Resolution | Phase 2 | `@driveflow/contracts` (`CANONICAL_PERMISSIONS`), `@driveflow/api` (`AuthorizationService`, `RolesService`) | Implemented in Phase 2 |
| Authentication, Sessions, MFA, OTP, Recovery | Phase 2 | `@driveflow/api` (`PasswordService`, `MfaService`, `OtpService`, `SessionService`, `PasswordRecoveryService`) | Implemented in Phase 2 |
| Account Provisioning & Invitations | Phase 2 | `@driveflow/api` (`ProvisioningService`) | Consumes Phase 6/17 ports |
| Separation of Duties & Two-Person Exceptional Access | Phase 2 | `@driveflow/api` (`SeparationOfDutiesService`, `TwoPersonExceptionalAccessService`) | Implemented in Phase 2 |
| Federated Search Framework & User Search | Phase 2 | `@driveflow/api` (`FederatedSearchService`, `UserSearchProvider`) | Domain providers owned by Phases 6 & 7 |
| Initial Notification Integration Slice | Phase 2 | `IOtpDeliveryPort`, `IInvitationDeliveryPort` | `PENDING_INTEGRATION` (Phase 17 adapters) |
| Settings Business Registry | Phase 3 | `@driveflow/contracts` (`PHASE3_SETTING_DEFINITIONS`), `@driveflow/api` (`SchoolSettingsService`, `OperatingScheduleService`, `SessionOutcomeMatrixService`, `LicenceRulesService`) | Single source of truth for school/branch settings, shifts, outcome matrix & licence rules |
| Courses, Packages, Standalone Products, Add-ons & Pricing Snapshots | Phase 4 | `@driveflow/contracts` (`phase4-courses.ts`), `@driveflow/api` (`CourseCatalogService`) | Owns `isGovernmentFee`, `dueBeforeTest`, `requiresLicenceTrack`, `nextCoursePathway`, immutable `PricingSnapshot` |
| Enquiries, Public Intake, Follow-ups, Trials, Admissions & Mobile Signatures | Phase 5 | `@driveflow/contracts` (`phase5-enquiries.ts`), `@driveflow/api` (`EnquiryService`, `AdmissionService`) | Consumes Phase 6/9/15 ports (`PENDING_INTEGRATION`) |
| Student Profiles, Guardians, Consent & Documents | Phase 6 | `@driveflow/contracts` (`phase6-students.ts`), `@driveflow/api` (`StudentProfileService`, `StudentSearchProvider`) | Implements `IStudentProfilePort` and `IGuardianLinkLookupPort` |
| Instructors, Qualifications, Shifts, Leave, Handover & Payout Agreements | Phase 7 | `@driveflow/contracts` (`phase7-instructors.ts`), `@driveflow/api` (`InstructorService`, `PayoutAgreementService`, `InstructorSearchProvider`) | Authoritative availability contract for Phase 9; implements `IAssignmentLookupPort` |
| Fleet, Simulators, Inspections, Breakdowns & Traffic Fines | Phase 8 | `@driveflow/contracts` (`phase8-fleet.ts`), `@driveflow/api` (`FleetService`) | Owns `hasDualControl`, `SimulatorResource`, `VehicleFine`, and repeat-breakdown/running-cost reports |
| Unified Scheduling, Self-Booking, Entitlement Ledger, Waitlists & Disruptions | Phase 9 | `@driveflow/contracts` (`phase9-scheduling.ts`), `@driveflow/api` (`SchedulingService`, `EntitlementLedgerService`) | Sole owner of all 6 booking types, canonical entitlement ledger & Phase 20 migration adjustment hook |
| Live Session Execution, Checklists, SOS, Group Attendance & CompletedWorkRecord | Phase 10 | `@driveflow/contracts` (`phase10-sessions.ts`), `@driveflow/api` (`SessionExecutionService`) | Implements `ISessionExecutionLookupPort` (Phase 8) and `IPractisedVehicleHistoryPort` (Phase 9) |
| Driving Progress, Versioned Skill Catalogue & 3-Role Dashboards | Phase 11 | `@driveflow/contracts` (`phase11-progress.ts`), `@driveflow/api` (`DrivingProgressService`) | Consumes Phase 14 outcome enum (`PASS | NEEDS_IMPROVEMENT | INCOMPLETE | INCONCLUSIVE`) without emitting post-pass triggers |
| Theory Learning, Question Bank, Mock Tests & Theory-Ready Queue | Phase 12 | `@driveflow/contracts` (`phase12-theory.ts`), `@driveflow/api` (`TheoryService`) | Server-side scoring, hidden answer keys pre-submit, strictly separate from Phase 14 official LL tests |
| Licence Applications, LL Validity, 30-Day Wait & RTO Tracking | Phase 13 | `@driveflow/contracts` (`phase13-licence.ts`), `@driveflow/api` (`LicenceApplicationService`) | Consumes Phase 3 `LicenceRuleVersion` (no duplicate `LicenceRuleTemplate`) & Phase 6 docs |
| Internal Assessments, Official LL/DL Tests, `dueBeforeTest` Gate & Post-Pass | Phase 14 | `@driveflow/contracts` (`phase14-tests.ts`), `@driveflow/api` (`Phase14TestService`) | Sole emitter of `POST_PASS_WORKFLOW_TRIGGERED`; implements `IInternalAssessmentLookupPort` |
| Invoicing, GST Tax Engine, Govt Fee Remittance, Receipts & Outgoing Disbursements | Phase 15 | `@driveflow/contracts` (`phase15-finance.ts`), `@driveflow/api` (`Phase15FinanceService`) | Implements `IPaymentGateEligibilityPort` & `IInvoiceRequestPort`; owns `Disbursement` (all 6 types) |
| Instructor Payouts, Payroll Runs, Adjustments & Fine-Deduction Guardrails | Phase 16 | `@driveflow/contracts` (`phase16-payroll.ts`), `@driveflow/api` (`Phase16PayrollService`) | Consumes Phases 3, 7, 8, 10; syncs bidirectionally with Phase 15; non-instructor staff agreements documented as `PENDING_INTEGRATION` |
| Full Notification Delivery & Channels | Phase 17 | `@driveflow/contracts` (`phase17-notifications.ts`), `@driveflow/api` (`Phase17NotificationService`) | Implements `INotificationDeliveryPort`, `IOtpDeliveryPort`, `IInvitationDeliveryPort`; multi-channel adapters, inbox, 24h cron reminders & urgent routing |
| Dashboards, First-Attempt Pass Rates, Fleet/Income Reports & Snapshots | Phase 18 | `@driveflow/contracts` (`phase18-analytics.ts`), `@driveflow/api` (`Phase18AnalyticsService`) | Read-only rollups over Phases 3–16; separate LL vs DL pass rates, CSV formula sanitization & zero-PII shared snapshots |
| AI Scope Audit & Governance Gate | Phase 19 | `docs/architecture/phase19-decision-record.json` | Decision: `NO_APPROVED_AI_SCOPE`; all workflows run deterministically with zero external AI SDKs |
| E2E Integration Orchestration, Legacy Migration & Rollback | Phase 20 | `@driveflow/contracts` (`phase20-migration.ts`), `@driveflow/api` (`Phase20MigrationService`) | Orchestrates Phases 6, 9 (`MIGRATION_ADJUSTMENT`), 13 (`HAS_LL`), and 15 (`OpeningBalanceMigrationRecord`) |
| Canonical Documentation Index, Runbooks & Consistency Audit | Phase 21 | `README.md`, `docs/INDEX.md` | Preserves existing `docs/` directories; zero code drift across Phases 1–20 |
