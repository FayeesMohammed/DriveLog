# Integration Status Registry (G-1, G-2)

## Required Build Order (G-3)
`1 -> 2 (+ Phase 17 core slice) -> 3 -> 4 -> 6 -> 7 -> 8 -> 9 -> 11 (skill catalogue) -> 10 -> 15 -> 16 -> 5 -> 11 (progress) -> 12 -> 13 -> 14 -> 17 (full) -> 18 -> 19 -> 20 -> 21`

## Infrastructure & Cross-Phase Integration Status

| Integration / Capability | Owner | Consumer(s) | Status | Fake Adapter / Notes |
| --- | --- | --- | --- | --- |
| Event infrastructure & envelope | Phase 1 | All Phases | `IMPLEMENTED` | `TransactionalOutboxService` + `EventSchemaRegistry` |
| Outbox infrastructure & priority lanes | Phase 1 | All Phases | `IMPLEMENTED` | `CRITICAL`, `NORMAL`, `LOW` |
| Reminder scheduling (`reminder.schedule`, `reminder.cancel`) | Phase 1 | Phases 4, 8, 9, 10, 14, 17 | `IMPLEMENTED` | `SchedulerService` |
| Permission & RBAC resolution (`AuthorizationService`, `RolesService`, `ScopeResolver`, `assertSeparationOfDuties`) | Phase 2 | All Phases | `IMPLEMENTED` | Canonical registry in `@driveflow/contracts` |
| `IAssignmentLookupPort` | Phase 7 | Phase 2 (`AuthorizationService`) | `IMPLEMENTED` | `InstructorService.getAssignedStudentIds` |
| Instructor `ISearchProvider` | Phase 7 | Phase 2 (`FederatedSearchService`) | `IMPLEMENTED` | `InstructorSearchProvider` |
| Authoritative Instructor Availability & Payout Agreements | Phase 7 | Phases 9, 16 | `IMPLEMENTED` | `InstructorService.getAvailabilityForBooking`, `PayoutAgreementService` |
| `ISessionExecutionLookupPort` | Phase 10 | Phase 8 (`FleetService.recordFine`) | `IMPLEMENTED` | `SessionExecutionService.findExecutionByVehicleAndTime` |
| `IPractisedVehicleHistoryPort` | Phase 10 | Phase 9 (`SchedulingService`) | `IMPLEMENTED` | `SessionExecutionService.getMostPractisedVehiclesForStudent` |
| `CompletedWorkRecord` & Live Session Execution | Phase 10 | Phases 8, 9, 16, 17, 18 | `IMPLEMENTED` | `SessionExecutionService` |
| `IInternalAssessmentLookupPort` | Phase 14 | Phase 11 (`DrivingProgressService`) | `IMPLEMENTED` | `Phase14TestService.getLatestInternalAssessment` |
| `IPaymentGateEligibilityPort` | Phase 15 | Phase 14 (`Phase14TestService`) | `IMPLEMENTED` | `Phase15FinanceService.checkDueBeforeTestEligibility` |
| Theory Learning, Mock Tests & Theory-Ready Queue | Phase 12 | Phases 9, 10, 13, 18 | `IMPLEMENTED` | `TheoryService` |
| Licence Applications, LL Validity, 30-Day Wait & RTO Pipelines | Phase 13 | Phases 6, 14, 17, 18 | `IMPLEMENTED` | `LicenceApplicationService` |
| Payroll Calculation, Deduction Guardrails & Disbursement Handoff | Phase 16 | Phases 15, 17, 18 | `IMPLEMENTED` | `Phase16PayrollService` (Non-instructor staff salary agreements documented as manual input pending HR phase) |
| Dashboards, Pass Rates, Revenue & Fleet Reports, Exports & Snapshots | Phase 18 | Owner / Branch / Finance / Fleet | `IMPLEMENTED` | `Phase18AnalyticsService` (read-only rollups across Phases 3–16) |
| AI Scope Audit & Governance Gate | Phase 19 | All Phases | `IMPLEMENTED` | `NO_APPROVED_AI_SCOPE` — zero AI dependencies; deterministic execution verified |
| Legacy Migration Orchestration & 9 E2E Acceptance Workflows | Phase 20 | Phases 1–19 | `IMPLEMENTED` | `Phase20MigrationService` + E2E workflows A–I verified |
| Canonical Documentation Index & Handover Runbooks | Phase 21 | All Phases | `IMPLEMENTED` | `README.md`, `docs/INDEX.md`, and runbooks verified |
| `ITrialBookingPort` | Phase 9 | Phase 5 (`EnquiryService`) | `IMPLEMENTED` | Unified `Booking` (`TRIAL_LESSON`) in Phase 9 |
| Unified Scheduling & Entitlement Ledger | Phase 9 | Phases 5, 10, 14, 17, 20 | `IMPLEMENTED` | `SchedulingService` + `EntitlementLedgerService` |
| `IGuardianLinkLookupPort` | Phase 6 | Phase 2 (`AuthorizationService`) | `IMPLEMENTED` | `StudentProfileService.getLinkedStudents` |
| `IStudentProfilePort` (from Admission) | Phase 6 | Phase 5 (`AdmissionService`) | `IMPLEMENTED` | `StudentProfileService.findOrCreateStudentFromAdmission` |
| Student `ISearchProvider` | Phase 6 | Phase 2 (`FederatedSearchService`) | `IMPLEMENTED` | `StudentSearchProvider` |
| Student & Instructor `ISearchProvider` registrations | Phases 6, 7 | Phase 2 (`FederatedSearchService`) | `PENDING_INTEGRATION` | User provider implemented in Phase 2 |
| `IOtpDeliveryPort` & `IInvitationDeliveryPort` | Phase 17 | Phase 2 (`OtpService`, `ProvisioningService`) | `IMPLEMENTED` | `Phase17NotificationService` (SMS/Email adapters) |
| `student.created`, `guardian.linked`, `enrollment.created` handlers | Phases 4, 6 | Phase 2 (`ProvisioningService`) | `PENDING_INTEGRATION` | Contract-tested with fixture events |
| Notification delivery (`INotificationDeliveryPort`) | Phase 17 | Phase 1 (`SchedulerService`), all domain phases | `IMPLEMENTED` | `Phase17NotificationService` (In-app, Email, SMS, WhatsApp) |
| Later domain-event producers | Phases 4–17 | Outbox / Phase 17 | `PENDING_INTEGRATION` | Schemas registered in `event-registry.md` |
| School Settings, Schedule, Outcome Matrix & Licence Rules | Phase 3 | Phases 4–17 | `IMPLEMENTED` | Consumed via `SchoolSettingsService`, `OperatingScheduleService`, `SessionOutcomeMatrixService`, `LicenceRulesService` |
| Course Catalog, Fee Components, Pathways & Pricing Snapshots | Phase 4 | Phases 5, 9, 13, 14, 15, 17 | `IMPLEMENTED` | Consumed via `CourseCatalogService.createPricingSnapshot` |
| `IStudentProfilePort` (from Admission) | Phase 6 | Phase 5 (`AdmissionService`) | `PENDING_INTEGRATION` | `FakeStudentProfileAdapter` in `@driveflow/contracts` |
| `ITrialBookingPort` | Phase 9 | Phase 5 (`EnquiryService`) | `PENDING_INTEGRATION` | `FakeTrialBookingAdapter` in `@driveflow/contracts` |
| `IInvoiceRequestPort` | Phase 15 | Phase 5 (`AdmissionService`) | `IMPLEMENTED` | `Phase15FinanceService.requestInvoiceForSnapshot` |
