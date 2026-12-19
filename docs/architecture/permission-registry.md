# Canonical Permission Registry (Generated)

> **DO NOT EDIT MANUALLY.** Generated from `@driveflow/contracts` (`packages/contracts/src/permission-registry.ts`).

Legend: `†` Sensitive, `‡` Requires Separation of Duties, `★` Not assignable to custom roles.

| Key | Module | Owning Phase | Audience | Scopes | Risk | Flags |
| --- | --- | --- | --- | --- | --- | --- |
| `CAN_VIEW_SCHOOLS` | Platform | Phase 1 | PLATFORM | SCHOOL | LOW | ★ |
| `CAN_CREATE_SCHOOLS` | Platform | Phase 1 | PLATFORM | SCHOOL | HIGH | ★ |
| `CAN_EDIT_SCHOOLS` | Platform | Phase 1 | PLATFORM | SCHOOL | MEDIUM | ★ |
| `CAN_ACTIVATE_SCHOOLS` | Platform | Phase 1 | PLATFORM | SCHOOL | HIGH | ★ |
| `CAN_SUSPEND_SCHOOLS` | Platform | Phase 1 | PLATFORM | SCHOOL | HIGH | ★ |
| `CAN_ASSIGN_SCHOOL_ADMINISTRATORS` | Platform | Phase 1 | PLATFORM | SCHOOL | CRITICAL | †★ |
| `CAN_MANAGE_PLATFORM_ADMINISTRATORS` | Platform | Phase 2 | PLATFORM | SCHOOL | CRITICAL | †‡★ |
| `CAN_MANAGE_PLATFORM_SETTINGS` | Platform | Phase 1 | PLATFORM | SCHOOL | HIGH | ★ |
| `CAN_VIEW_PLATFORM_AUDIT_LOGS` | Platform | Phase 1 | PLATFORM | SCHOOL | HIGH | †★ |
| `CAN_REQUEST_EXCEPTIONAL_ACCESS` | Platform | Phase 2 | PLATFORM | SCHOOL | CRITICAL | †★ |
| `CAN_APPROVE_EXCEPTIONAL_ACCESS` | Platform | Phase 2 | PLATFORM | SCHOOL | CRITICAL | †‡★ |
| `CAN_MANAGE_BACKUPS` | Platform | Phase 1 | PLATFORM | SCHOOL | CRITICAL | †★ |
| `CAN_VIEW_SYSTEM_HEALTH` | Platform | Phase 1 | PLATFORM | SCHOOL | LOW | ★ |
| `CAN_MANAGE_SYSTEM_OPERATIONS` | Platform | Phase 1 | PLATFORM | SCHOOL | CRITICAL | †★ |
| `CAN_VIEW_USERS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_CREATE_USERS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_EDIT_USERS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_INVITE_USERS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_DEACTIVATE_USERS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_RESET_USER_CREDENTIALS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_REVOKE_USER_SESSIONS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_ROLES` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_ASSIGN_PERMISSIONS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_MANAGE_BRANCH_ACCESS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_ACCESS_AUDIT_LOGS` | Users & Access | Phase 2 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_SECURITY_POLICY` | Users & Access | Phase 2 | STAFF | SCHOOL | CRITICAL | †★ |
| `CAN_VIEW_SCHOOL_SETTINGS` | School & Branch | Phase 3 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_SCHOOL_SETTINGS` | School & Branch | Phase 3 | STAFF | SCHOOL | HIGH | † |
| `CAN_MANAGE_BRANCH_SETTINGS` | School & Branch | Phase 3 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_LICENCE_RULES` | School & Branch | Phase 3 | STAFF | SCHOOL | HIGH | † |
| `CAN_CONFIRM_LICENCE_RULES` | School & Branch | Phase 3 | STAFF | SCHOOL | CRITICAL | †‡ |
| `CAN_VIEW_BRANCHES` | School & Branch | Phase 1 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_BRANCHES` | School & Branch | Phase 1 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_ENQUIRIES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_CREATE_ENQUIRIES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_EDIT_ENQUIRIES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_ASSIGN_ENQUIRIES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_FOLLOWUPS` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_TRIALS` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_CONVERT_ENQUIRIES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_ADMISSIONS` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_ADMISSIONS` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_APPROVE_ADMISSIONS` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_CAPTURE_SIGNATURES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_SIGNATURES` | Enquiries & Admissions | Phase 4 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_STUDENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH, ASSIGNED, LINKED | LOW | — |
| `CAN_CREATE_STUDENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_EDIT_STUDENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_ARCHIVE_STUDENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MERGE_STUDENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL | HIGH | † |
| `CAN_VIEW_GUARDIAN_DETAILS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_GUARDIAN_RELATIONSHIPS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_EMERGENCY_CONTACTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_STUDENT_NOTES` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_STUDENT_NOTES` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_STUDENT_DOCUMENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_UPLOAD_STUDENT_DOCUMENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VERIFY_DOCUMENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_DOCUMENT_REQUIREMENTS` | Students & Guardians | Phase 6 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_VIEW_COURSES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_CREATE_COURSES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_EDIT_COURSES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_PUBLISH_COURSES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_ARCHIVE_COURSES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_PACKAGES` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_STANDALONE_PRODUCTS` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_ADDONS` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_COURSE_PRICING` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | HIGH | † |
| `CAN_MANAGE_DISCOUNTS` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | HIGH | † |
| `CAN_MANAGE_COURSE_PATHWAYS` | Courses & Enrollments | Phase 5 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_CREATE_PURCHASES` | Courses & Enrollments | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_ENROLLMENTS` | Courses & Enrollments | Phase 6 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_ENROLLMENTS` | Courses & Enrollments | Phase 6 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_INSTRUCTORS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_CREATE_INSTRUCTORS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_EDIT_INSTRUCTORS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VERIFY_INSTRUCTOR_QUALIFICATIONS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_INSTRUCTOR_SHIFTS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_INSTRUCTOR_LEAVE` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_APPROVE_INSTRUCTOR_LEAVE` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_INSTRUCTOR_ASSIGNMENTS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_PAYOUT_AGREEMENTS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_PAYOUT_AGREEMENTS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_APPROVE_PAYOUT_AGREEMENTS` | Instructors | Phase 7 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_VIEW_FLEET` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_FLEET` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_RETIRE_VEHICLES` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_VEHICLE_DOCUMENTS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VERIFY_VEHICLE_DOCUMENTS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_VEHICLE_MAINTENANCE` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_CLEAR_VEHICLE_FOR_SERVICE` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_CHECKLISTS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_COMPLETE_INSPECTIONS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_REPORT_VEHICLE_BREAKDOWNS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_VEHICLE_EXPENSES` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_VEHICLE_USAGE` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_VEHICLE_FINES` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_SIMULATORS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_SIMULATORS` | Fleet & Simulators | Phase 12 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_BOOKINGS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_CREATE_BOOKINGS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_EDIT_BOOKINGS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_CANCEL_BOOKINGS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_RESCHEDULE_BOOKINGS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_WAITLIST` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_GROUP_SESSIONS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_TEST_VEHICLE_RESERVATIONS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_DISRUPTIONS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_BOOKING_PREFERENCES` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_PICKUP_LOCATIONS` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_OVERRIDE_BOOKING_POLICY` | Scheduling & Entitlements | Phase 8 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_ENTITLEMENTS` | Scheduling & Entitlements | Phase 6 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_ADJUST_ENTITLEMENTS` | Scheduling & Entitlements | Phase 6 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_LESSON_OPERATIONS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_START_LESSONS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_COMPLETE_LESSONS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_RECORD_ATTENDANCE` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_VERIFY_LESSON_COMPLETION` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_OVERRIDE_LESSON_READINESS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_AMEND_SESSION_RECORDS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_TRIGGER_SOS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_REPORT_SAFETY_INCIDENTS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_SAFETY_INCIDENTS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_SAFETY_INCIDENTS` | Lessons & Safety | Phase 9 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_DRIVING_PROGRESS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED, LINKED | LOW | — |
| `CAN_MANAGE_SKILL_CATALOGUE` | Driving Progress | Phase 11 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_SKILL_ASSESSMENTS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_MANAGE_INSTRUCTOR_FEEDBACK` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_VIEW_LEARNER_READINESS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_MANAGE_INTERNAL_ASSESSMENTS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_VIEW_INTERNAL_ASSESSMENTS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_RECOMMEND_EXTRA_LESSONS` | Driving Progress | Phase 11 | STAFF | SCHOOL, BRANCH, ASSIGNED | MEDIUM | — |
| `CAN_MANAGE_THEORY_CONTENT` | Theory | Phase 13 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_QUESTION_BANK` | Theory | Phase 13 | STAFF | SCHOOL | HIGH | † |
| `CAN_MANAGE_MOCK_TESTS` | Theory | Phase 13 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_THEORY_SESSIONS` | Theory | Phase 13 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_THEORY_PROGRESS` | Theory | Phase 13 | STAFF | SCHOOL, BRANCH, ASSIGNED, LINKED | LOW | — |
| `CAN_VIEW_MOCK_TEST_RESULTS` | Theory | Phase 13 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_LICENCE_APPLICATIONS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_MANAGE_LICENCE_APPLICATIONS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_LICENCE_DOCUMENTS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_RTO_TRACKING` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_RECORD_LICENCE_ISSUANCE` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_CORRECT_LICENCE_VALIDITY` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_DRIVING_TESTS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH, ASSIGNED | LOW | — |
| `CAN_MANAGE_DRIVING_TESTS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_RECORD_OFFICIAL_TEST_RESULTS` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_OVERRIDE_TEST_PAYMENT_GATE` | Licence & Tests | Phase 14 | STAFF | SCHOOL, BRANCH | CRITICAL | † |
| `CAN_OVERRIDE_LICENCE_WAIT_PERIOD` | Licence & Tests | Phase 13 | STAFF | SCHOOL | CRITICAL | † |
| `CAN_VIEW_STUDENT_BALANCES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_FINANCIAL_RECORDS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_INVOICES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_ISSUE_INVOICES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VOID_INVOICES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_COLLECT_PAYMENTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VERIFY_PAYMENTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | ‡ |
| `CAN_ALLOCATE_PAYMENTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_REVERSE_ALLOCATIONS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_REQUEST_REFUNDS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_APPROVE_REFUNDS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_ISSUE_CREDIT_NOTES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_MANAGE_FINANCIAL_ADJUSTMENTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_RECORD_EXPENSES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_APPROVE_EXPENSES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | ‡ |
| `CAN_MANAGE_OUTGOING_PAYMENTS` | Financial | Phase 15 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_APPROVE_OUTGOING_PAYMENTS` | Financial | Phase 15 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_REMIT_GOVERNMENT_FEES` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_PERFORM_RECONCILIATION` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_OPENING_BALANCES` | Financial | Phase 10 | STAFF | SCHOOL | HIGH | † |
| `CAN_APPROVE_OPENING_BALANCES` | Financial | Phase 10 | STAFF | SCHOOL | CRITICAL | †‡ |
| `CAN_MANAGE_FINANCIAL_CONFIGURATION` | Financial | Phase 10 | STAFF | SCHOOL | CRITICAL | † |
| `CAN_VIEW_FINANCIAL_REPORTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_TAX_REPORTS` | Financial | Phase 10 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_PAYROLL` | Payroll | Phase 16 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_PAYROLL` | Payroll | Phase 16 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_MANAGE_PAYROLL_ADJUSTMENTS` | Payroll | Phase 16 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_APPROVE_PAYROLL` | Payroll | Phase 16 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_SUBMIT_DISBURSEMENTS` | Payroll | Phase 16 | STAFF | SCHOOL, BRANCH | CRITICAL | †‡ |
| `CAN_MANAGE_NOTIFICATION_TEMPLATES` | Notifications | Phase 17 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_MANAGE_NOTIFICATION_SETTINGS` | Notifications | Phase 17 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_MANAGE_NOTIFICATION_PROVIDERS` | Notifications | Phase 17 | STAFF | SCHOOL | HIGH | † |
| `CAN_VIEW_DELIVERY_LOGS` | Notifications | Phase 17 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_SEND_MANUAL_COMMUNICATIONS` | Notifications | Phase 17 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_SEND_BULK_NOTIFICATIONS` | Notifications | Phase 17 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_COMMUNICATION_HISTORY` | Notifications | Phase 17 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_DASHBOARD` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_OWNER_DASHBOARD` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL | HIGH | † |
| `CAN_VIEW_STUDENT_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_ADMISSION_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_LESSON_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_INSTRUCTOR_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_FLEET_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_LICENCE_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_ASSESSMENT_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_TEST_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_FINANCIAL_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_PAYROLL_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_VIEW_NOTIFICATION_ANALYTICS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_VIEW_OPERATIONAL_ALERTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_ACKNOWLEDGE_ALERTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_MANAGE_SAVED_REPORTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | LOW | — |
| `CAN_EXPORT_REPORTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_SHARE_REPORTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | HIGH | † |
| `CAN_MANAGE_SCHEDULED_REPORTS` | Analytics & Reporting | Phase 18 | STAFF | SCHOOL, BRANCH | MEDIUM | — |
| `CAN_VIEW_MIGRATION` | Data Migration | Phase 19 | STAFF | SCHOOL | MEDIUM | — |
| `CAN_EXECUTE_MIGRATION` | Data Migration | Phase 19 | STAFF | SCHOOL | CRITICAL | †‡ |
| `CAN_APPROVE_MIGRATION` | Data Migration | Phase 19 | STAFF | SCHOOL | CRITICAL | †‡ |
| `CAN_VIEW_OWN_PROFILE` | Self-Service | Phase 2 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_VIEW_OWN_TRAINING` | Self-Service | Phase 2 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_VIEW_OWN_FINANCIALS` | Self-Service | Phase 10 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_MAKE_OWN_PAYMENTS` | Self-Service | Phase 10 | SELF_SERVICE | OWN, LINKED | MEDIUM | ★ |
| `CAN_VIEW_OWN_DOCUMENTS` | Self-Service | Phase 6 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_UPLOAD_OWN_DOCUMENTS` | Self-Service | Phase 6 | SELF_SERVICE | OWN, LINKED | MEDIUM | ★ |
| `CAN_CREATE_SELF_BOOKINGS` | Self-Service | Phase 8 | SELF_SERVICE | OWN, LINKED | MEDIUM | ★ |
| `CAN_MANAGE_OWN_BOOKINGS` | Self-Service | Phase 8 | SELF_SERVICE | OWN, LINKED | MEDIUM | ★ |
| `CAN_MANAGE_OWN_PREFERENCES` | Self-Service | Phase 8 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_TAKE_MOCK_TESTS` | Self-Service | Phase 13 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_RESPOND_TO_RECOMMENDATIONS` | Self-Service | Phase 11 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_ACKNOWLEDGE_OWN_LESSONS` | Self-Service | Phase 9 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_VIEW_NOTIFICATIONS` | Self-Service | Phase 17 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES` | Self-Service | Phase 17 | SELF_SERVICE | OWN, LINKED | LOW | ★ |
| `CAN_VIEW_OWN_SCHEDULE` | Self-Service | Phase 7 | SELF_SERVICE | OWN | LOW | ★ |
| `CAN_MANAGE_OWN_LEAVE` | Self-Service | Phase 7 | SELF_SERVICE | OWN | MEDIUM | ★ |
| `CAN_VIEW_OWN_PAYSLIP` | Self-Service | Phase 16 | SELF_SERVICE | OWN | LOW | ★ |
| `CAN_VIEW_OWN_PAYOUT_AGREEMENT` | Self-Service | Phase 7 | SELF_SERVICE | OWN | LOW | ★ |

## Deprecated & Removed Keys

| Old Key | Status | Replaced By | Note |
| --- | --- | --- | --- |
| `CAN_MANAGE_VEHICLES` | DEPRECATED | `CAN_MANAGE_FLEET` | Alias |
| `CAN_VERIFY_STUDENT_DOCUMENTS` | DEPRECATED | `CAN_VERIFY_DOCUMENTS` | Alias |
| `CAN_REPORT_BREAKDOWNS` | DEPRECATED | `CAN_REPORT_VEHICLE_BREAKDOWNS` | Alias |
| `CAN_BULK_REASSIGN_BOOKINGS` | DEPRECATED | `CAN_MANAGE_DISRUPTIONS` | Alias |
| `CAN_MANAGE_INSTRUCTOR_AVAILABILITY` | DEPRECATED | `CAN_MANAGE_INSTRUCTOR_SHIFTS` | Alias |
| `CAN_MANAGE_SCHOOLS` | DEPRECATED | `CAN_VIEW_SCHOOLS` | Split into CAN_VIEW_SCHOOLS + CAN_EDIT_SCHOOLS (platform only) |
| `CAN_VIEW_DRIVING_ASSESSMENTS` | DEPRECATED | `CAN_VIEW_DRIVING_PROGRESS` | Split into CAN_VIEW_DRIVING_PROGRESS + CAN_VIEW_INTERNAL_ASSESSMENTS |
| `CAN_MANAGE_DRIVING_ASSESSMENTS` | DEPRECATED | `CAN_MANAGE_SKILL_ASSESSMENTS` | Split into CAN_MANAGE_SKILL_ASSESSMENTS + CAN_MANAGE_INTERNAL_ASSESSMENTS |
| `CAN_VIEW_ANALYTICS` | DEPRECATED | `CAN_VIEW_DASHBOARD` | Split into per-domain analytics keys |
| `CAN_ACT_AS_EXAMINER` | REMOVED | `CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS` | Removed |
| `CAN_USE_AI_FEATURES` | REMOVED | None | Removed |
| `CAN_MANAGE_AI_SETTINGS` | REMOVED | None | Removed |
| `CAN_VIEW_AI_USAGE` | REMOVED | None | Removed |
