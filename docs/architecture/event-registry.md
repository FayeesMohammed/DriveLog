# Event Registry (G-2)

Authoritative schemas live in [`packages/contracts/src/events.ts`](../../packages/contracts/src/events.ts).

## Phase 1 Implemented Event Contracts

| Event Type | Version | Owning Phase | Producer | Priority | School Context | Branch Context |
| --- | --- | --- | --- | --- | --- | --- |
| `school.created` | v1 | Phase 1 | `platform-onboarding-service` | `NORMAL` | Required | `OPTIONAL` |
| `school.updated` | v1 | Phase 1 | `platform-onboarding-service` | `NORMAL` | Required | `ABSENT` |
| `branch.created` | v1 | Phase 1 | `branch-service` | `NORMAL` | Required | `MANDATORY` |
| `branch.updated` | v1 | Phase 1 | `branch-service` | `NORMAL` | Required | `MANDATORY` |
| `user.created` | v1 | Phase 2 | `users-service` | `NORMAL` | Optional | `OPTIONAL` |
| `user.deactivated` | v1 | Phase 2 | `users-service` | `NORMAL` | Required | `OPTIONAL` |
| `access.changed` | v1 | Phase 2 | `roles-service` | `NORMAL` | Required | `OPTIONAL` |
| `exceptional_access.granted` | v1 | Phase 2 | `exceptional-access-service` | `CRITICAL` | Required | `ABSENT` |
| `SCHOOL_SETTINGS_UPDATED` | v1 | Phase 3 | `school-settings-service` | `NORMAL` | Required | `ABSENT` |
| `BRANCH_SETTINGS_OVERRIDDEN` | v1 | Phase 3 | `school-settings-service` | `NORMAL` | Required | `MANDATORY` |
| `LICENCE_RULE_VERSION_PUBLISHED` | v1 | Phase 3 | `licence-rules-service` | `NORMAL` | Required | `ABSENT` |
| `OUTCOME_MATRIX_UPDATED` | v1 | Phase 3 | `outcome-matrix-service` | `NORMAL` | Required | `ABSENT` |
| `COURSE_PUBLISHED` | v1 | Phase 4 | `course-catalog-service` | `NORMAL` | Required | `OPTIONAL` |
| `PRICING_VERSION_PUBLISHED` | v1 | Phase 4 | `course-catalog-service` | `NORMAL` | Required | `ABSENT` |
| `PRODUCT_ARCHIVED` | v1 | Phase 4 | `course-catalog-service` | `NORMAL` | Required | `ABSENT` |
| `NEXT_COURSE_PATHWAY_UPDATED` | v1 | Phase 4 | `course-catalog-service` | `NORMAL` | Required | `ABSENT` |
| `ENQUIRY_CREATED` | v1 | Phase 5 | `enquiry-service` | `NORMAL` | Required | `MANDATORY` |
| `ENQUIRY_ASSIGNED` | v1 | Phase 5 | `enquiry-service` | `NORMAL` | Required | `MANDATORY` |
| `FOLLOW_UP_DUE` | v1 | Phase 5 | `enquiry-service` | `NORMAL` | Required | `MANDATORY` |
| `TRIAL_OUTCOME_RECORDED` | v1 | Phase 5 | `enquiry-service` | `NORMAL` | Required | `MANDATORY` |
| `ADMISSION_SIGNED` | v1 | Phase 5 | `admission-service` | `NORMAL` | Required | `MANDATORY` |
| `ADMISSION_APPROVED` | v1 | Phase 5 | `admission-service` | `NORMAL` | Required | `MANDATORY` |
| `STUDENT_ENROLLED` | v1 | Phase 5 | `admission-service` | `NORMAL` | Required | `MANDATORY` |
| `STANDALONE_PURCHASE_CREATED` | v1 | Phase 5 | `admission-service` | `NORMAL` | Required | `MANDATORY` |
| `INSTRUCTOR_AVAILABILITY_CHANGED` | v1 | Phase 7 | `instructor-service` | `NORMAL` | Required | `OPTIONAL` |
| `INSTRUCTOR_LEAVE_APPROVED` | v1 | Phase 7 | `instructor-service` | `NORMAL` | Required | `OPTIONAL` |
| `INSTRUCTOR_UNAVAILABLE_URGENT` | v1 | Phase 7 | `instructor-service` | `CRITICAL` | Required | `OPTIONAL` |
| `INSTRUCTOR_ASSIGNMENT_CHANGED` | v1 | Phase 7 | `instructor-service` | `NORMAL` | Required | `OPTIONAL` |
| `INSTRUCTOR_HANDOVER_COMPLETED` | v1 | Phase 7 | `instructor-service` | `NORMAL` | Required | `OPTIONAL` |
| `INSTRUCTOR_QUALIFICATION_EXPIRING` | v1 | Phase 7 | `instructor-service` | `NORMAL` | Required | `ABSENT` |
| `PAYOUT_AGREEMENT_VERSION_PUBLISHED` | v1 | Phase 7 | `payout-agreement-service` | `NORMAL` | Required | `ABSENT` |
| `VEHICLE_STATUS_CHANGED` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `VEHICLE_BREAKDOWN` | v1 | Phase 8 | `fleet-service` | `CRITICAL` | Required | `MANDATORY` |
| `VEHICLE_UNAVAILABLE` | v1 | Phase 8 | `fleet-service` | `CRITICAL` | Required | `MANDATORY` |
| `VEHICLE_DOC_EXPIRING` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `VEHICLE_MAINTENANCE_DUE` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `VEHICLE_FINE_RECORDED` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `VEHICLE_EXPENSE_RECORDED` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `VEHICLE_INSPECTION_FAILED` | v1 | Phase 8 | `fleet-service` | `CRITICAL` | Required | `MANDATORY` |
| `VEHICLE_CLEARED_FOR_SERVICE` | v1 | Phase 8 | `fleet-service` | `NORMAL` | Required | `MANDATORY` |
| `BOOKING_CONFIRMED` | v1 | Phase 9 | `scheduling-service` | `NORMAL` | Required | `MANDATORY` |
| `BOOKING_RESCHEDULED` | v1 | Phase 9 | `scheduling-service` | `NORMAL` | Required | `MANDATORY` |
| `BOOKING_DISRUPTED` | v1 | Phase 9 | `scheduling-service` | `CRITICAL` | Required | `MANDATORY` |
| `WAITLIST_OFFER_CREATED` | v1 | Phase 9 | `scheduling-service` | `NORMAL` | Required | `MANDATORY` |
| `ENTITLEMENT_RESERVED` | v1 | Phase 9 | `entitlement-ledger-service` | `NORMAL` | Required | `OPTIONAL` |
| `ENTITLEMENT_RELEASED` | v1 | Phase 9 | `entitlement-ledger-service` | `NORMAL` | Required | `OPTIONAL` |
| `ENTITLEMENT_CONSUMED` | v1 | Phase 9 | `entitlement-ledger-service` | `NORMAL` | Required | `OPTIONAL` |
| `MIGRATION_ENTITLEMENT_ADJUSTED` | v1 | Phase 9 | `entitlement-ledger-service` | `NORMAL` | Required | `ABSENT` |
| `SESSION_STARTED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SESSION_PAUSED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SESSION_INTERRUPTED` | v1 | Phase 10 | `session-execution-service` | `CRITICAL` | Required | `MANDATORY` |
| `SESSION_COMPLETED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SESSION_OUTCOME_FINALIZED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SESSION_ODOMETER_RECORDED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `GROUP_ATTENDANCE_FINALIZED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SOS_INCIDENT_CREATED` | v1 | Phase 10 | `session-execution-service` | `CRITICAL` | Required | `MANDATORY` |
| `VEHICLE_BREAKDOWN_REPORTED` | v1 | Phase 10 | `session-execution-service` | `CRITICAL` | Required | `MANDATORY` |
| `COMPLETED_WORK_RECORD_CREATED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `COMPLETED_WORK_RECORD_AMENDED` | v1 | Phase 10 | `session-execution-service` | `NORMAL` | Required | `MANDATORY` |
| `SKILL_ASSESSMENT_CREATED` | v1 | Phase 11 | `driving-progress-service` | `NORMAL` | Required | `MANDATORY` |
| `DRIVING_PROGRESS_UPDATED` | v1 | Phase 11 | `driving-progress-service` | `NORMAL` | Required | `MANDATORY` |
| `READINESS_STATUS_CHANGED` | v1 | Phase 11 | `driving-progress-service` | `NORMAL` | Required | `MANDATORY` |
| `INSTRUCTOR_FEEDBACK_CREATED` | v1 | Phase 11 | `driving-progress-service` | `NORMAL` | Required | `MANDATORY` |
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
