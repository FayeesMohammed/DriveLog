# Enum Registry (G-2)

Authoritative TypeScript definitions live in [`packages/contracts/src/enums.ts`](../../packages/contracts/src/enums.ts).

| Enum | Values | Owning Phase |
| --- | --- | --- |
| `SchoolStatus` | `PENDING_SETUP`, `ACTIVE`, `SUSPENDED`, `ARCHIVED` | Phase 1 |
| `BranchStatus` | `ACTIVE`, `INACTIVE`, `ARCHIVED` | Phase 1 |
| `PlatformRole` | `PLATFORM_SUPER_ADMIN`, `PLATFORM_OPERATOR`, `PLATFORM_AUDITOR` | Phase 1 |
| `SchoolRole` | `SCHOOL_ADMIN`, `BRANCH_MANAGER`, `INSTRUCTOR`, `STAFF`, `STUDENT`, `GUARDIAN` | Phase 1 |
| `OperationSource` | `API`, `JOB`, `EVENT`, `MIGRATION`, `PLATFORM` | Phase 1 |
| `PriorityClass` | `CRITICAL`, `NORMAL`, `LOW` | Phase 1 |
| `EventProcessingStatus` | `PENDING`, `PROCESSING`, `PROCESSED`, `FAILED`, `DEAD_LETTERED` | Phase 1 |
| `ScheduledJobStatus` | `SCHEDULED`, `RUNNING`, `COMPLETED`, `FAILED`, `CANCELLED` | Phase 1 |
| `IdempotencyStatus` | `IN_PROGRESS`, `COMPLETED`, `FAILED` | Phase 1 |
| `Provenance` | `NATIVE`, `IMPORTED` | Phase 1 |
| `OfflineRequestState` | `PENDING_LOCAL`, `CONFIRMED`, `FAILED` | Phase 1 |
| `SettingScope` | `PLATFORM`, `SCHOOL`, `BRANCH` | Phase 1 |
| `ExceptionalAccessStatus` | `PENDING_APPROVAL`, `ACTIVE`, `EXPIRED`, `REVOKED` | Phase 1 / Phase 2 |
| `MembershipKind` | `STAFF`, `STUDENT`, `GUARDIAN` | Phase 2 |
| `AccountStatus` | `PROVISIONED`, `INVITED`, `ACTIVE`, `SUSPENDED`, `DEACTIVATED` | Phase 2 |
| `ProfileType` | `STUDENT`, `INSTRUCTOR`, `GUARDIAN` | Phase 2 |
| `OtpPurpose` | `LOGIN`, `INVITE_ACCEPT`, `RECOVERY` | Phase 2 |
| `PermissionAudience` | `PLATFORM`, `STAFF`, `SELF_SERVICE` | Phase 2 |
| `PermissionRisk` | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` | Phase 2 |
| `PermissionStatus` | `ACTIVE`, `DEPRECATED`, `REMOVED` | Phase 2 |
| `ScopeKind` | `SCHOOL`, `BRANCH`, `OWN`, `ASSIGNED`, `LINKED` | Phase 2 |
| `BranchRestrictionMode` | `ALL_BRANCHES`, `SELECTED` | Phase 2 |
| `SystemRoleKey` | `ADMIN`, `INSTRUCTOR`, `OFFICE_STAFF`, `STUDENT`, `PARENT`, `BRANCH_MANAGER`, `FRONT_DESK`, `ACCOUNTS`, `LICENCE_COORDINATOR` | Phase 2 |
| `GuardianLinkFlag` | `VIEW_TRAINING`, `VIEW_FINANCIALS`, `MANAGE_BOOKINGS`, `RECEIVE_NOTIFICATIONS` | Phase 2 |
| `SoDRuleKey` | `REFUND`, `EXPENSE`, `OUTGOING_PAYMENT`, `DISBURSEMENT`, `PAYROLL_APPROVAL`, `PAYOUT_AGREEMENT`, `FINANCIAL_ADJUSTMENT`, `PAYMENT_VERIFICATION`, `OPENING_BALANCE`, `MIGRATION`, `LICENCE_RULE`, `PERMISSION_GRANT`, `EXCEPTIONAL_ACCESS` | Phase 2 |
| `StudentAccountProvisioningMode` | `MANUAL`, `ON_ENROLLMENT` | Phase 2 |
| `AuditAction` | `SCHOOL_CREATED`, `SCHOOL_ACTIVATED`, `SCHOOL_SUSPENDED`, `SCHOOL_UPDATED`, `BRANCH_CREATED`, `BRANCH_UPDATED`, `BRANCH_MOVED`, `ADMIN_ASSIGNED`, `ACCESS_CHANGED`, `PERMISSION_CHANGED`, `TENANT_CONTEXT_CHANGED`, `DATA_MIGRATION`, `PLATFORM_ACTION`, `CRITICAL_CONFIG_CHANGED`, `EXCEPTIONAL_ACCESS_GRANTED`, `EXCEPTIONAL_ACCESS_REVOKED`, `EVENT_REPLAYED`, `SCHEDULER_ADMIN_ACTION`, `FILE_UPLOADED`, `FILE_ACCESSED`, `FILE_DELETED` | Phase 1 |
