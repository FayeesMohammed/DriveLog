# Event Registry (G-2)

Authoritative schemas live in [`packages/contracts/src/events.ts`](../../packages/contracts/src/events.ts).

## Phase 1 Implemented Event Contracts

| Event Type | Version | Owning Phase | Producer | Priority | School Context | Branch Context |
| --- | --- | --- | --- | --- | --- | --- |
| `school.created` | v1 | Phase 1 | `platform-onboarding-service` | `NORMAL` | Required | `OPTIONAL` |
| `school.updated` | v1 | Phase 1 | `platform-onboarding-service` | `NORMAL` | Required | `ABSENT` |
| `branch.created` | v1 | Phase 1 | `branch-service` | `NORMAL` | Required | `MANDATORY` |
| `branch.updated` | v1 | Phase 1 | `branch-service` | `NORMAL` | Required | `MANDATORY` |
| `user.created` | v1 | Phase 1 | `identity-service` | `NORMAL` | Optional | `OPTIONAL` |
| `reminder.schedule` | v1 | Phase 1 | `owning-business-phase` | `NORMAL` | Required | `OPTIONAL` |
| `reminder.cancel` | v1 | Phase 1 | `owning-business-phase` | `NORMAL` | Required | `OPTIONAL` |

## Registered Future-Phase Domain Event Contracts

| Event Type | Version | Owning Phase | Priority | Branch Context |
| --- | --- | --- | --- | --- |
| `student.created` | v1 | Phase 4 | `NORMAL` | `OPTIONAL` |
| `guardian.linked` | v1 | Phase 4 | `NORMAL` | `OPTIONAL` |
| `enrollment.created` | v1 | Phase 6 | `NORMAL` | `MANDATORY` |
| `booking.created` | v1 | Phase 8 | `NORMAL` | `MANDATORY` |
| `booking.cancelled` | v1 | Phase 8 | `NORMAL` | `MANDATORY` |
| `lesson.started` | v1 | Phase 9 | `NORMAL` | `MANDATORY` |
| `lesson.completed` | v1 | Phase 9 | `NORMAL` | `MANDATORY` |
| `session.work_recorded` | v1 | Phase 9 | `NORMAL` | `MANDATORY` |
| `vehicle.restricted` | v1 | Phase 12 | `CRITICAL` | `MANDATORY` |
| `instructor.unavailable` | v1 | Phase 7 | `CRITICAL` | `MANDATORY` |
| `disruption.triggered` | v1 | Phase 9 | `CRITICAL` | `MANDATORY` |
| `resource.restricted` | v1 | Phase 8 | `CRITICAL` | `MANDATORY` |
| `vehicle_expense.recorded` | v1 | Phase 12 | `NORMAL` | `MANDATORY` |
| `invoice.created` | v1 | Phase 10 | `NORMAL` | `OPTIONAL` |
| `payment.received` | v1 | Phase 10 | `NORMAL` | `OPTIONAL` |
| `payroll.approved` | v1 | Phase 15 | `NORMAL` | `OPTIONAL` |
| `notification.requested` | v1 | Phase 17 | `NORMAL` | `OPTIONAL` |
| `post_pass.requested` | v1 | Phase 14 | `NORMAL` | `OPTIONAL` |
