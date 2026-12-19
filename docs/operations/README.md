# Operations, Urgent Alerts & Rollback Runbook

## 1. Scheduled Cron Runners
- **24h Lesson Reminders (Phase 17):** `Phase17NotificationService.runLessonReminderScheduler` evaluates confirmed bookings against Phase 3 `lessonReminderLeadHours` (default `[24]`) in `schoolTimezone`, and cancels `PENDING` jobs when bookings are cancelled, rescheduled, or disrupted.
- **LL Expiry & 30-Day Wait Period (Phase 13):** `LicenceApplicationService.dispatchScheduledReminders` idempotently emits `LL_EXPIRY_WARNING` (`30/15/7/1/0`), `LL_EXPIRED`, `DL_WAIT_PERIOD_ENDING` (`3/0`), and `DL_WAIT_PERIOD_COMPLETE` via `LicenceReminderLog`.

## 2. Channel Adapters & Urgent Routing
- `Phase17NotificationService` supports `IN_APP`, `EMAIL`, `SMS`, and `WHATSAPP` via `IChannelProviderAdapter` (`SandboxChannelAdapter` in dev/test).
- `priority = URGENT` (`VEHICLE_BREAKDOWN`, `INSTRUCTOR_UNAVAILABLE_URGENT`, `SOS_INCIDENT_CREATED`) bypasses quiet hours and digest batching.

## 3. Backup, Restore & Migration Rollback
- Every Prisma migration directory in `packages/db/prisma/migrations/00XX_*` ships a matching `rollback.sql`.
- Phase 20 migration batches support atomic rollback via `Phase20MigrationService.rollbackBatch(ctx, migrationBatchId)`, reversing Phase 15 opening balances and clearing staging refs.
