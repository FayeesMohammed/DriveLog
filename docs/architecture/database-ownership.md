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
| `UserProfileLink` | School-owned | Phase 2 | Yes | No | Unique `(userId, schoolId, profileType)` and `(schoolId, profileType, profileId)` |
| `Permission` | Platform-owned | Phase 2 | No | No | Synced from `@driveflow/contracts` canonical registry |
| `Role` | School-owned | Phase 2 | Yes | No | Unique `(schoolId, name)` and `(schoolId, key)` |
| `RoleVersion` | School-owned (via `Role`) | Phase 2 | Via `Role` | No | Unique `(roleId, versionNumber)` |
| `RolePermission` | School-owned (via `Role`) | Phase 2 | Via `Role` | No | Unique `(roleId, permissionKey)` |
| `UserRole` | School-owned | Phase 2 | Yes | No | Unique `(membershipId, roleId)` |
| `UserPermissionGrant` | School-owned | Phase 2 | Yes | No | Direct grants with optional `expiresAt` |
| `RefreshTokenFamily` | Identity / Session | Phase 2 | No | No | Family-level revocation on reuse detection |
| `Session` | Identity / Session | Phase 2 | Optional | No | Tracks `securityVersion`, `refreshHash`, `revokedAt` |
| `OtpChallenge` | Auth / OTP | Phase 2 | Yes | No | Stores keyed HMAC `codeHash` only |
| `PasswordResetToken` | Auth / Recovery | Phase 2 | No | No | Single-use hashed token, max 30 min expiry |
| `MfaCredential` | Auth / MFA | Phase 2 | No | No | Encrypted TOTP secret + hashed recovery codes |
| `SecurityPolicy` | School-owned | Phase 2 | Yes (`PK`) | No | `requireMfaForSensitiveRoles`, `studentAccountProvisioning`, session bounds |
| `SoDWaiver` | School-owned | Phase 2 | Yes | No | Audited waivers for waivable SoD rules |
| `SchoolSetting` | School-owned | Phase 3 | Yes | No | Unique `(schoolId, key)`; tracks version & starter-default confirmation |
| `BranchSettingOverride` | Branch-owned | Phase 3 | Yes | Yes | Composite FK `(branchId, schoolId) -> Branch(id, schoolId)` |
| `OperatingShift` | School-owned (optional branch) | Phase 3 | Yes | Optional | Multi-shift & break windows |
| `SchoolHoliday` | School-owned (optional branch) | Phase 3 | Yes | Optional | Closures & special working days |
| `SessionOutcomeMatrixVersion` | School-owned | Phase 3 | Yes | No | Immutable once referenced; unique `(schoolId, version)` |
| `LicenceRuleTemplate` | School-owned | Phase 3 | Yes | No | Sole owner (no duplicate in Phase 13) |
| `LicenceRuleVersion` | School-owned | Phase 3 | Yes | No | Immutable once referenced; unique `(templateId, version)` |
| `SettingsAuditLog` | School-owned | Phase 3 | Yes | Optional | Append-only settings change history |
| `CourseCategory` | School-owned | Phase 4 | Yes | No | Unique `(schoolId, code)` |
| `CourseProduct` | School-owned | Phase 4 | Yes | Optional (`branchIds`) | Courses, packages, pay-per-lesson, refresher, add-on/licence products |
| `NextCoursePathway` | School-owned | Phase 4 | Yes | No | Consumed directly by Phase 14 & Phase 17 |
| `AddonService` | School-owned | Phase 4 | Yes | Optional (`branchIds`) | Reusable add-ons with `FeeComponent` flags |
| `PricingVersion` | School-owned | Phase 4 | Yes | No | Immutable once referenced (`isReferenced = true`) |
| `FeeComponent` | School-owned | Phase 4 | Yes | No | Owns `isGovernmentFee`, `dueBeforeTest`, `taxClassificationCode` |
| `PricingSnapshot` | Branch-scoped | Phase 4 | Yes | Yes | Immutable snapshot consumed by Phase 5, Phase 14, Phase 15 |
| `Enquiry` | Branch-scoped | Phase 5 | Yes | Yes (`preferredBranchId`) | Captures Scene-1 intake fields + duplicate warnings |
| `EnquiryStatusHistory` | School-owned | Phase 5 | Yes | No | Immutable status transitions |
| `FollowUp` | Branch-scoped | Phase 5 | Yes | Yes | Scheduled follow-up tasks |
| `TrialRequest` | Branch-scoped | Phase 5 | Yes | Yes | Stores `trialFeeSnapshot` & Phase 10-gated outcome |
| `AdmissionApplication` | Branch-scoped | Phase 5 | Yes | Yes | Zero re-entry admission workflow |
| `AdmissionSignature` | School-owned | Phase 5 | Yes | No | Mobile touch signature metadata referencing Phase 1 `StoredFile` |
| `Enrollment` | Branch-scoped | Phase 5 | Yes | Yes | Course/Package enrollment linking student & `PricingSnapshot` |
| `StandalonePurchase` | Branch-scoped | Phase 5 | Yes | Yes | Pay-per-lesson / Refresher purchase without forcing `Enrollment` |
| `StudentProfile` | Branch-scoped | Phase 6 | Yes | Yes (`preferredBranchId`) | Permanent student profile with `pg_trgm` GIN index |
| `GuardianProfile` | School-owned | Phase 6 | Yes | No | Guardian contact & relationship |
| `GuardianStudentLink` | School-owned | Phase 6 | Yes | No | `LINKED` scope & minor consent tracking |
| `StudentDocument` | School-owned | Phase 6 | Yes | Optional | References Phase 1 `StoredFile` (`fileId`) + verification status |
| `DocumentRequirement` | School-owned | Phase 6 | Yes | No | School document requirements |
| `InstructorProfile` | School-owned | Phase 7 | Yes | `branchIds[]` | Linked 1:1 to Phase 2 `User` per school; owns `gender`, categories, languages |
| `InstructorQualification` | School-owned | Phase 7 | Yes | No | Certifications & expiry tracking |
| `StudentInstructorAssignment` | School-owned | Phase 7 | Yes | No | Partial unique index: 1 active primary instructor per student |
| `InstructorHandover` | School-owned | Phase 7 | Yes | No | Immutable handover log preserving Phase 10/11 attribution |
| `InstructorShift` | Branch-scoped | Phase 7 | Yes | Yes | Regular weekly shifts (multi-shift/day) |
| `InstructorShiftException` | School-owned | Phase 7 | Yes | No | Date-specific shift overrides |
| `InstructorLeaveRequest` | School-owned | Phase 7 | Yes | No | Standard leave + urgent same-day sick call |
| `InstructorPayoutAgreement` | School-owned | Phase 7 | Yes | No | Per-instructor agreement root |
| `InstructorPayoutAgreementVersion` | School-owned | Phase 7 | Yes | No | Versioned agreement (immutable once referenced by Phase 16) |
| `InstructorPayoutRateRule` | School-owned | Phase 7 | Yes | No | Rate rules (`FIXED_MONTHLY`, `HOURLY`, `PER_PRACTICAL_LESSON`, etc.) |
| `Vehicle` | Branch-scoped | Phase 8 | Yes | Yes | Road vehicles with `hasDualControl` & authoritative status |
| `SimulatorResource` | Branch-scoped | Phase 8 | Yes | Yes | Non-road simulator inventory for Phases 9 & 10 |
| `VehicleDocument` | School-owned | Phase 8 | Yes | No | Enforces Phase 3 `vehicleDocEnforcementMode` |
| `VehicleChecklist` | School-owned | Phase 8 | Yes | No | Versioned inspection checklists |
| `VehicleInspection` | School-owned | Phase 8 | Yes | No | Pre-use, post-use, scheduled, maintenance, incident inspections |
| `VehicleMaintenance` | School-owned | Phase 8 | Yes | No | Preventive/corrective servicing |
| `VehicleBreakdown` | Branch-scoped | Phase 8 | Yes | Yes | Breakdowns & repeat-breakdown tracking |
| `VehicleOdometerRecord` | School-owned | Phase 8 | Yes | No | Odometer history synced from Phase 10 |
| `VehicleFine` | Branch-scoped | Phase 8 | Yes | Yes | Traffic fines with Phase 10 automatic driver attribution |
| `VehicleExpenseReference` | Branch-scoped | Phase 8 | Yes | Yes | Links operational expenses & fines to Phase 15 |
| `Booking` | Branch-scoped | Phase 9 | Yes | Yes | Unified 6-type booking model with `provenance` & `migrationBatchId` |
| `ResourceReservation` | School-owned | Phase 9 | Yes | No | `btree_gist` exclusion constraint prevents overlapping reservations |
| `EntitlementGrant` | School-owned | Phase 9 | Yes | No | Canonical entitlement balance with `provenance` & `migrationBatchId` |
| `EntitlementLedgerEntry` | School-owned | Phase 9 | Yes | No | Append-only ledger (`MIGRATION_ADJUSTMENT` supported) |
| `EntitlementReservation` | School-owned | Phase 9 | Yes | No | 1:1 credit hold per confirmed booking |
| `RecurringBookingSeries` | Branch-scoped | Phase 9 | Yes | Yes | Recurring booking pattern metadata |
| `BookingWaitlistEntry` | Branch-scoped | Phase 9 | Yes | Yes | Priority waitlist queue |
| `BookingDisruption` | Branch-scoped | Phase 9 | Yes | Yes | Flags bookings disrupted by Phase 7/8 events |
| `SessionExecution` | Branch-scoped | Phase 10 | Yes | Yes | Unified 5-type execution lifecycle with `provenance` & `migrationBatchId` |
| `GroupAttendanceRecord` | School-owned | Phase 10 | Yes | No | Per-participant attendance (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`) |
| `SosIncident` | Branch-scoped | Phase 10 | Yes | Yes | Idempotent SOS emergency incident tracking |
| `CompletedWorkRecord` | Branch-scoped | Phase 10 | Yes | Yes | Canonical factual record consumed by Phase 16 payroll |
| `DrivingSkillCategory` | School-owned | Phase 11 | Yes | No | Skill categories |
| `DrivingSkillDefinition` | School-owned | Phase 11 | Yes | No | Skill definitions |
| `DrivingSkillDefinitionVersion` | School-owned | Phase 11 | Yes | No | Versioned skill criteria |
| `DrivingProgress` | Branch-scoped | Phase 11 | Yes | Yes | Longitudinal learner progress per enrollment |
| `DrivingSkillAssessment` | School-owned | Phase 11 | Yes | No | Append-only skill assessments preserving `instructorId` |
| `DrivingProgressFeedback` | School-owned | Phase 11 | Yes | No | Visibility-controlled feedback (`INTERNAL_STAFF`, `STUDENT`, `GUARDIAN`) |
| `DrivingProgressHistory` | School-owned | Phase 11 | Yes | No | Longitudinal progress audit trail |
| `TheoryCategory` | School-owned | Phase 12 | Yes | No | Syllabus categories |
| `TheoryTopic` | School-owned | Phase 12 | Yes | No | Syllabus topics |
| `TheoryModule` | School-owned | Phase 12 | Yes | No | Syllabus modules |
| `TheoryLesson` | School-owned | Phase 12 | Yes | No | Syllabus lessons |
| `TheoryContentVersion` | School-owned | Phase 12 | Yes | No | Versioned theory content |
| `TheoryQuestion` | School-owned | Phase 12 | Yes | No | Question bank root |
| `TheoryQuestionVersion` | School-owned | Phase 12 | Yes | No | Multilingual question bank versions |
| `MockTest` | School-owned | Phase 12 | Yes | No | Mock test definitions |
| `MockTestConfigurationVersion` | School-owned | Phase 12 | Yes | No | Mock test scoring & attempt rules |
| `MockTestAttempt` | Branch-scoped | Phase 12 | Yes | Yes | Server-scored attempt snapshots |
| `MockTestAttemptQuestion` | School-owned | Phase 12 | Yes | No | Per-question attempt answers |
| `TheoryLearningProgress` | Branch-scoped | Phase 12 | Yes | Yes | Advisory theory readiness (`Theory-Ready` queue) |
| `TheoryTopicProgress` | School-owned | Phase 12 | Yes | No | Per-topic accuracy |
| `LicenceApplication` | Branch-scoped | Phase 13 | Yes | Yes | LL & DL applications referencing Phase 3 `LicenceRuleVersion` |
| `LLValidityRecord` | Branch-scoped | Phase 13 | Yes | Yes | LL expiry & `dlEligibleFromDate` countdowns |
| `LicenceApplicationDocument` | School-owned | Phase 13 | Yes | No | References Phase 6 `StudentDocument` |
| `LicenceStatusHistory` | School-owned | Phase 13 | Yes | No | Append-only application status audit trail |
| `LicenceReminderLog` | School-owned | Phase 13 | Yes | No | Idempotency log for expiry/wait-period reminders |
| `InternalDrivingAssessment` | Branch-scoped | Phase 14 | Yes | Yes | Canonical internal assessment (`PASS | NEEDS_IMPROVEMENT | INCOMPLETE | INCONCLUSIVE`) |
| `OfficialLicenceTest` | Branch-scoped | Phase 14 | Yes | Yes | Official LL & DL tests with `provenance` & `migrationBatchId` |
| `ExtraLessonRecommendation` | Branch-scoped | Phase 14 | Yes | Yes | "Arrange Additional Lesson" loop |
| `PostPassWorkflowLog` | School-owned | Phase 14 | Yes | No | Idempotent log for sole `postPassTrigger` emissions |
| `TaxProfile` | School-owned | Phase 15 | Yes | No | GSTIN, PAN, stateCode, invoice/receipt/credit note prefixes |
| `Invoice` | Branch-scoped | Phase 15 | Yes | Yes | Separates `subtotalSchoolFees`, `totalTaxAmount`, and `totalGovernmentFees` |
| `InvoiceLineItem` | School-owned | Phase 15 | Yes | No | Preserves `isGovernmentFee`, `dueBeforeTest`, and `taxSnapshotJson` |
| `InstalmentScheduleItem` | School-owned | Phase 15 | Yes | No | Calendar and milestone (`BEFORE_LL_TEST`, `BEFORE_DL_TEST`) instalments |
| `Payment` | Branch-scoped | Phase 15 | Yes | Yes | Incoming payments with `provenance` & `migrationBatchId` |
| `Receipt` | Branch-scoped | Phase 15 | Yes | Yes | Separate immutable receipt numbering sequence |
| `PaymentAllocation` | School-owned | Phase 15 | Yes | No | Line-item and instalment payment allocations |
| `CreditNote` | School-owned | Phase 15 | Yes | No | Tax & fee adjustment credit notes |
| `GovernmentFeeRemittance` | Branch-scoped | Phase 15 | Yes | Yes | Pass-through RTO fee remittance tracking |
| `PayeeReference` | School-owned | Phase 15 | Yes | No | Masked payee references for outgoing disbursements |
| `Disbursement` | Branch-scoped | Phase 15 | Yes | Yes | Outgoing payments (`INSTRUCTOR_PAYOUT`, `STAFF_SALARY`, `VEHICLE_FINE`, `VEHICLE_EXPENSE`, `SUPPLIER_PAYMENT`, `REFUND`) |
| `OpeningBalanceMigrationRecord` | Branch-scoped | Phase 15 | Yes | Yes | Phase 20 opening balance preview/import/rollback hook |
| `PayableBatch` | Branch-scoped | Phase 16 | Yes | Optional | Payroll period & batch totals (`DRAFT` -> `CLOSED`) |
| `PayrollEntry` | School-owned | Phase 16 | Yes | No | Per-payee payout summary & Phase 15 disbursement sync |
| `PayrollLineItem` | School-owned | Phase 16 | Yes | No | Unique `sourceWorkRecordId` prevents double-paying lessons |
| `PayrollDeductionProposal` | Branch-scoped | Phase 16 | Yes | Yes | Evidence + `responsibilityStatus=INSTRUCTOR` + human approval guardrail |
| `NotificationTemplate` | School-owned (nullable for system) | Phase 17 | Yes | No | Versioned templates per `(eventKey, channel, locale)` |
| `NotificationPreference` | School-owned | Phase 17 | Yes | No | User channel toggles & quiet hours (bypassed for `URGENT`) |
| `Notification` | Branch-scoped | Phase 17 | Yes | Optional | In-app inbox source of truth (`readStatus`: `UNREAD | READ`) |
| `NotificationDeliveryAttempt` | School-owned | Phase 17 | Yes | No | Separate per-channel `deliveryStatus` & masked address |
| `ScheduledReminderJob` | School-owned | Phase 17 | Yes | No | Idempotent cron tracker for 24h day-before lesson reminders |
| `SharedAnalyticsSnapshot` | School-owned | Phase 18 | Yes | Optional | Expiring, revocable read-only aggregate KPI snapshots (zero PII) |
| `ReportExportAudit` | School-owned | Phase 18 | Yes | Optional | Audit log for CSV/PDF/JSON exports |
| `MigrationOrchestrationBatch` | Branch-scoped | Phase 20 | Yes | Yes | Staged migration batch status, errors & reconciliation summary |
| `MigrationStagingRow` | School-owned | Phase 20 | Yes | No | Staged legacy rows keyed by `(schoolId, migrationBatchId, legacyRef)` |

## Migratable Entities (F-30)

All migratable entities must include `provenance` (`NATIVE | IMPORTED`, default `NATIVE`) and `migrationBatchId` (nullable).

| Entity | Owning Phase | Status | Notes |
| --- | --- | --- | --- |
| `Booking` | Phase 9 | `IMPLEMENTED` | Includes `provenance` & `migrationBatchId` |
| `Session` | Phase 10 | `PLANNED` | Will include `provenance` & `migrationBatchId` |
| `OfficialLicenceTest` | Phase 14 | `IMPLEMENTED` | Includes `provenance` & `migrationBatchId` |
| `Payment` | Phase 15 | `IMPLEMENTED` | Includes `provenance` & `migrationBatchId` |
| `EntitlementGrant` | Phase 9 | `IMPLEMENTED` | Includes `provenance` & `migrationBatchId` |
| `EntitlementLedgerEntry` | Phase 9 | `IMPLEMENTED` | Includes `provenance` & `migrationBatchId` |

## Reviewed Raw-SQL Migrations (F-31)

| Migration | Owning Phase | Table(s) | Constraint / Purpose | Reason Raw SQL Is Necessary |
| --- | --- | --- | --- | --- |
| `0001_phase1_init` | Phase 1 | `Branch`, `ExceptionalAccessGrant`, `OutboxEvent`, `Setting`, `SchoolMembership`, `StoredFile`, `IdempotencyRecord` | Partial unique HQ index (`Branch_one_hq_per_school_idx`), check constraints, and PostgreSQL RLS policies (`app.current_school_id` / `app.bypass_rls`) | Prisma schema does not natively express partial unique indexes, CHECK constraints, or PostgreSQL RLS policies |
| `0002_default_school_backfill_and_constraints` | Phase 1 | `School`, `Branch`, `AuditLog` | Idempotent default school & initial HQ branch bootstrap + migration audit entry | Idempotent SQL `ON CONFLICT DO NOTHING` seed/backfill migration |
| `0003_phase2_auth_rbac` | Phase 2 | `User`, `ExceptionalAccessGrant`, `UserProfileLink`, `Role`, `UserRole`, `UserPermissionGrant`, `SecurityPolicy`, `SoDWaiver` | `pg_trgm` GIN index on `User.fullName`, identifier/24h/two-person check constraints, and Phase 2 RLS policies | Prisma does not natively express `pg_trgm` GIN indexes, interval/cross-column CHECK constraints, or PostgreSQL RLS policies |
| `0004_phase3_settings_and_rules` | Phase 3 | `SchoolSetting`, `BranchSettingOverride`, `OperatingShift`, `SchoolHoliday`, `SessionOutcomeMatrixVersion`, `LicenceRuleTemplate`, `LicenceRuleVersion`, `SettingsAuditLog` | Positive days CHECK constraint on `LicenceRuleVersion` and Phase 3 RLS policies | Prisma does not natively express CHECK constraints or PostgreSQL RLS policies |
| `0005_phase4_courses_and_pricing` | Phase 4 | `CourseCategory`, `CourseProduct`, `NextCoursePathway`, `AddonService`, `PricingVersion`, `FeeComponent`, `PricingSnapshot` | Non-negative monetary CHECK constraints on `FeeComponent` and `PricingSnapshot` + Phase 4 RLS policies | Prisma does not natively express CHECK constraints or PostgreSQL RLS policies |
| `0006_phase5_enquiries_and_admissions` | Phase 5 | `Enquiry`, `EnquiryStatusHistory`, `FollowUp`, `TrialRequest`, `AdmissionApplication`, `AdmissionSignature`, `Enrollment`, `StandalonePurchase` | PostgreSQL RLS policies for Phase 5 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0007_phase6_students_guardians_documents` | Phase 6 | `StudentProfile`, `GuardianProfile`, `GuardianStudentLink`, `StudentDocument`, `DocumentRequirement` | `pg_trgm` GIN index on `StudentProfile.fullName` + Phase 6 RLS policies | Prisma does not natively express `pg_trgm` GIN indexes or PostgreSQL RLS policies |
| `0008_phase7_instructors_and_payouts` | Phase 7 | `InstructorProfile`, `InstructorQualification`, `StudentInstructorAssignment`, `InstructorHandover`, `InstructorShift`, `InstructorShiftException`, `InstructorLeaveRequest`, `InstructorPayoutAgreement`, `InstructorPayoutAgreementVersion`, `InstructorPayoutRateRule` | Partial unique active assignment index + Phase 7 RLS policies | Prisma does not natively express partial unique indexes or PostgreSQL RLS policies |
| `0009_phase8_fleet_and_simulators` | Phase 8 | `Vehicle`, `SimulatorResource`, `VehicleDocument`, `VehicleChecklist`, `VehicleInspection`, `VehicleMaintenance`, `VehicleBreakdown`, `VehicleOdometerRecord`, `VehicleFine`, `VehicleExpenseReference` | Non-negative odometer & fine amount CHECK constraints + Phase 8 RLS policies | Prisma does not natively express CHECK constraints or PostgreSQL RLS policies |
| `0010_phase9_scheduling_and_entitlements` | Phase 9 | `ResourceReservation`, `Booking`, `EntitlementGrant`, `EntitlementLedgerEntry`, `EntitlementReservation`, `RecurringBookingSeries`, `BookingWaitlistEntry`, `BookingDisruption` | `btree_gist` time-range exclusion constraint (`ResourceReservation_no_overlap_excl`) + Phase 9 RLS policies | Prisma does not natively express `btree_gist` exclusion constraints or PostgreSQL RLS policies |
| `0011_phase10_session_execution` | Phase 10 | `SessionExecution`, `GroupAttendanceRecord`, `SosIncident`, `CompletedWorkRecord` | Odometer order CHECK constraint (`endingOdometerKm >= startingOdometerKm`) + Phase 10 RLS policies | Prisma does not natively express CHECK constraints or PostgreSQL RLS policies |
| `0012_phase11_driving_progress` | Phase 11 | `DrivingProgress`, `DrivingSkillCategory`, `DrivingSkillDefinition`, `DrivingSkillDefinitionVersion`, `DrivingSkillAssessment`, `DrivingProgressFeedback`, `DrivingProgressHistory` | PostgreSQL RLS policies for Phase 11 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0013_phase12_theory_learning` | Phase 12 | `TheoryCategory`, `TheoryTopic`, `TheoryModule`, `TheoryLesson`, `TheoryContentVersion`, `TheoryQuestion`, `TheoryQuestionVersion`, `MockTest`, `MockTestConfigurationVersion`, `MockTestAttempt`, `MockTestAttemptQuestion`, `TheoryLearningProgress`, `TheoryTopicProgress` | PostgreSQL RLS policies for Phase 12 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0014_phase13_licence_applications` | Phase 13 | `LicenceApplication`, `LLValidityRecord`, `LicenceApplicationDocument`, `LicenceStatusHistory`, `LicenceReminderLog` | PostgreSQL RLS policies for Phase 13 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0015_phase14_assessments_official_tests` | Phase 14 | `InternalDrivingAssessment`, `OfficialLicenceTest`, `ExtraLessonRecommendation`, `PostPassWorkflowLog` | PostgreSQL RLS policies for Phase 14 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0016_phase15_finance_gst_disbursements` | Phase 15 | `TaxProfile`, `Invoice`, `InvoiceLineItem`, `InstalmentScheduleItem`, `Payment`, `Receipt`, `PaymentAllocation`, `CreditNote`, `GovernmentFeeRemittance`, `PayeeReference`, `Disbursement`, `OpeningBalanceMigrationRecord` | PostgreSQL RLS policies for Phase 15 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0017_phase16_payroll_payouts` | Phase 16 | `PayableBatch`, `PayrollEntry`, `PayrollLineItem`, `PayrollDeductionProposal` | PostgreSQL RLS policies for Phase 16 school-owned tables | Prisma does not natively express PostgreSQL RLS policies |
| `0018_phase17_notifications` | Phase 17 | `NotificationTemplate`, `NotificationPreference`, `Notification`, `NotificationDeliveryAttempt`, `ScheduledReminderJob` | PostgreSQL RLS policies for Phase 17 tables (`NotificationTemplate` allows system rows where `schoolId IS NULL`) | Prisma does not natively express PostgreSQL RLS policies |
| `0019_phase18_analytics_snapshots` | Phase 18 | `SharedAnalyticsSnapshot`, `ReportExportAudit` | PostgreSQL RLS policies for Phase 18 tables | Prisma does not natively express PostgreSQL RLS policies |
| `0020_phase20_migration_orchestration` | Phase 20 | `MigrationOrchestrationBatch`, `MigrationStagingRow` | PostgreSQL RLS policies for Phase 20 migration staging tables | Prisma does not natively express PostgreSQL RLS policies |
