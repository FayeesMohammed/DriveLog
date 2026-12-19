# Event & Scheduling Infrastructure

## Event Envelope & Schema Registry
- All events use `EventEnvelope` (`eventId`, `eventType`, `schemaVersion`, `schoolId`, `branchId`, `isPlatformEvent`, `correlationId`, `idempotencyKey`, `priority`, `status`, `retryCount`, `nextRetryAt`, `deadLetteredAt`, `producer`, `payload`).
- `EventSchemaRegistry` validates payloads against registered schemas before enqueue and during processing.

## Transactional Outbox & Priority Lanes (F-32)
- `TransactionalOutboxService.enqueueInTransaction` writes events atomically with business state.
- Isolated worker lanes: `CRITICAL` (SOS, breakdown, disruption), `NORMAL` (bookings, payments, onboarding), `LOW` (analytics, bulk reports).
- `processLane(PriorityClass.CRITICAL)` runs independently so `LOW` traffic never delays `CRITICAL` events.

## Retry, Dead-Letter & Replay
- Exponential backoff per lane (`maxRetries`, `baseRetryDelayMs`).
- Exhausted events move to `DEAD_LETTERED`.
- `replayDeadLetter` enforces tenant/platform authorization, resets status, and records `AuditAction.EVENT_REPLAYED`.
- Handlers execute through `IdempotencyService` to prevent duplicate side effects.

## Scheduled Jobs, Timezones & Reminder Contracts (F-26)
- `SchedulerService` stores UTC timestamps, uses `localTimeToUtc` for IANA timezone + DST conversion, and acquires leased locks (`leaseOwner`, `leaseExpiresAt`) to prevent duplicate execution.
- Reminder contracts: `reminder.schedule` and `reminder.cancel` (`reminderKey`, `schoolId`, `branchId?`, `recipientRef`, `notificationType`, `fireAt`, `payloadRef`). Rescheduling cancels the prior key.

## Notification Ownership Boundary
- **Phase 1**: Owns event envelope, schema registry, transactional outbox, priority lanes, retry/dead-letter, scheduler, and reminder contracts. Does **not** implement notification delivery.
- **Phase 2**: Owns initial notification integration core slice (`PENDING_INTEGRATION`).
- **Phase 17**: Owns full notification delivery, channels, templates, preferences, and provider integrations (`INotificationDeliveryPort`, currently `PENDING_INTEGRATION`).
