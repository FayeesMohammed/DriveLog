# API & Event Contract Reference

All shared DTOs, enums, `OperationContext`, and event schemas live in `@driveflow/contracts` (`packages/contracts/src/`).

- **Event Contracts & Priority Lanes:** See [event-registry.md](../architecture/event-registry.md). Every event uses `TransactionalOutboxService` with `CRITICAL`, `NORMAL`, or `LOW` priority lanes.
- **Permission Keys:** All `226` canonical keys are documented in [permission-registry.md](../architecture/permission-registry.md) and enforced via `AuthorizationService.authorize(ctx, key)`.
- **Read-Only Analytics & Shared Snapshots (Phase 18):**
  - `Phase18AnalyticsService.getOverview` supports `TODAY`, `THIS_WEEK`, `THIS_MONTH`, and `CUSTOM` in `schoolTimezone`.
  - `Phase18AnalyticsService.createSharedSnapshot` & `getSharedSnapshotByToken` expose expiring, revocable, zero-PII aggregate KPI snapshots.
  - `Phase18AnalyticsService.exportReport` escapes CSV formula prefixes (`=`, `+`, `-`, `@`) and records `ReportExportAudit`.
