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
| Permissions & RBAC Resolution | Phase 2 | `IPermissionResolverPort` | `PENDING_INTEGRATION` (Fake adapter in Phase 1) |
| Initial Notification Integration Slice | Phase 2 | Phase 2 Core Slice | `PENDING_INTEGRATION` |
| Settings Business Registry | Phase 3 | `ISettingsService` (Phase 1 lookup) | Phase 3 defines business keys |
| Full Notification Delivery & Channels | Phase 17 | `INotificationDeliveryPort` | `PENDING_INTEGRATION` (Fake adapter in Phase 1) |
