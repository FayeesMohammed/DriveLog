# Integration Status Registry (G-1, G-2)

## Required Build Order (G-3)
`1 -> 2 (+ Phase 17 core slice) -> 3 -> 4 -> 6 -> 7 -> 8 -> 9 -> 11 (skill catalogue) -> 10 -> 15 -> 16 -> 5 -> 11 (progress) -> 12 -> 13 -> 14 -> 17 (full) -> 18 -> 19 -> 20 -> 21`

## Infrastructure & Cross-Phase Integration Status

| Integration / Capability | Owner | Consumer(s) | Status | Fake Adapter / Notes |
| --- | --- | --- | --- | --- |
| Event infrastructure & envelope | Phase 1 | All Phases | `IMPLEMENTED` | `TransactionalOutboxService` + `EventSchemaRegistry` |
| Outbox infrastructure & priority lanes | Phase 1 | All Phases | `IMPLEMENTED` | `CRITICAL`, `NORMAL`, `LOW` |
| Reminder scheduling (`reminder.schedule`, `reminder.cancel`) | Phase 1 | Phases 4, 8, 9, 10, 14, 17 | `IMPLEMENTED` | `SchedulerService` |
| Permission & RBAC resolution (`IPermissionResolverPort`) | Phase 2 | Phase 1 (`TenantContextResolver`) | `PENDING_INTEGRATION` | `FakePermissionResolverAdapter` in `@driveflow/contracts` |
| Initial notification integration slice | Phase 2 | Phase 1, Phase 17 | `PENDING_INTEGRATION` | Scheduled for Phase 2 core slice |
| Notification delivery (`INotificationDeliveryPort`) | Phase 17 | Phase 1 (`SchedulerService`), all domain phases | `PENDING_INTEGRATION` | `FakeNotificationDeliveryAdapter` in `@driveflow/contracts` |
| Later domain-event producers | Phases 4–17 | Outbox / Phase 17 | `PENDING_INTEGRATION` | Schemas registered in `event-registry.md` |
