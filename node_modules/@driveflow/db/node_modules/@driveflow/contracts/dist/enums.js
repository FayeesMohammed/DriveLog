/**
 * Central shared enums for DriveLog / DriveFlow.
 * Synchronized with docs/architecture/enum-registry.md.
 */
export var SchoolStatus;
(function (SchoolStatus) {
    SchoolStatus["PENDING_SETUP"] = "PENDING_SETUP";
    SchoolStatus["ACTIVE"] = "ACTIVE";
    SchoolStatus["SUSPENDED"] = "SUSPENDED";
    SchoolStatus["ARCHIVED"] = "ARCHIVED";
})(SchoolStatus || (SchoolStatus = {}));
export var BranchStatus;
(function (BranchStatus) {
    BranchStatus["ACTIVE"] = "ACTIVE";
    BranchStatus["INACTIVE"] = "INACTIVE";
    BranchStatus["ARCHIVED"] = "ARCHIVED";
})(BranchStatus || (BranchStatus = {}));
export var PlatformRole;
(function (PlatformRole) {
    PlatformRole["PLATFORM_SUPER_ADMIN"] = "PLATFORM_SUPER_ADMIN";
    PlatformRole["PLATFORM_OPERATOR"] = "PLATFORM_OPERATOR";
    PlatformRole["PLATFORM_AUDITOR"] = "PLATFORM_AUDITOR";
})(PlatformRole || (PlatformRole = {}));
export var SchoolRole;
(function (SchoolRole) {
    SchoolRole["SCHOOL_ADMIN"] = "SCHOOL_ADMIN";
    SchoolRole["BRANCH_MANAGER"] = "BRANCH_MANAGER";
    SchoolRole["INSTRUCTOR"] = "INSTRUCTOR";
    SchoolRole["STAFF"] = "STAFF";
    SchoolRole["STUDENT"] = "STUDENT";
    SchoolRole["GUARDIAN"] = "GUARDIAN";
})(SchoolRole || (SchoolRole = {}));
export var OperationSource;
(function (OperationSource) {
    OperationSource["API"] = "API";
    OperationSource["JOB"] = "JOB";
    OperationSource["EVENT"] = "EVENT";
    OperationSource["MIGRATION"] = "MIGRATION";
    OperationSource["PLATFORM"] = "PLATFORM";
})(OperationSource || (OperationSource = {}));
export var PriorityClass;
(function (PriorityClass) {
    PriorityClass["CRITICAL"] = "CRITICAL";
    PriorityClass["NORMAL"] = "NORMAL";
    PriorityClass["LOW"] = "LOW";
})(PriorityClass || (PriorityClass = {}));
export var EventProcessingStatus;
(function (EventProcessingStatus) {
    EventProcessingStatus["PENDING"] = "PENDING";
    EventProcessingStatus["PROCESSING"] = "PROCESSING";
    EventProcessingStatus["PROCESSED"] = "PROCESSED";
    EventProcessingStatus["FAILED"] = "FAILED";
    EventProcessingStatus["DEAD_LETTERED"] = "DEAD_LETTERED";
})(EventProcessingStatus || (EventProcessingStatus = {}));
export var ScheduledJobStatus;
(function (ScheduledJobStatus) {
    ScheduledJobStatus["SCHEDULED"] = "SCHEDULED";
    ScheduledJobStatus["RUNNING"] = "RUNNING";
    ScheduledJobStatus["COMPLETED"] = "COMPLETED";
    ScheduledJobStatus["FAILED"] = "FAILED";
    ScheduledJobStatus["CANCELLED"] = "CANCELLED";
})(ScheduledJobStatus || (ScheduledJobStatus = {}));
export var IdempotencyStatus;
(function (IdempotencyStatus) {
    IdempotencyStatus["IN_PROGRESS"] = "IN_PROGRESS";
    IdempotencyStatus["COMPLETED"] = "COMPLETED";
    IdempotencyStatus["FAILED"] = "FAILED";
})(IdempotencyStatus || (IdempotencyStatus = {}));
export var Provenance;
(function (Provenance) {
    Provenance["NATIVE"] = "NATIVE";
    Provenance["IMPORTED"] = "IMPORTED";
})(Provenance || (Provenance = {}));
export var OfflineRequestState;
(function (OfflineRequestState) {
    OfflineRequestState["PENDING_LOCAL"] = "PENDING_LOCAL";
    OfflineRequestState["CONFIRMED"] = "CONFIRMED";
    OfflineRequestState["FAILED"] = "FAILED";
})(OfflineRequestState || (OfflineRequestState = {}));
export var SettingScope;
(function (SettingScope) {
    SettingScope["PLATFORM"] = "PLATFORM";
    SettingScope["SCHOOL"] = "SCHOOL";
    SettingScope["BRANCH"] = "BRANCH";
})(SettingScope || (SettingScope = {}));
export var ExceptionalAccessStatus;
(function (ExceptionalAccessStatus) {
    ExceptionalAccessStatus["ACTIVE"] = "ACTIVE";
    ExceptionalAccessStatus["EXPIRED"] = "EXPIRED";
    ExceptionalAccessStatus["REVOKED"] = "REVOKED";
})(ExceptionalAccessStatus || (ExceptionalAccessStatus = {}));
export var AuditAction;
(function (AuditAction) {
    AuditAction["SCHOOL_CREATED"] = "SCHOOL_CREATED";
    AuditAction["SCHOOL_ACTIVATED"] = "SCHOOL_ACTIVATED";
    AuditAction["SCHOOL_SUSPENDED"] = "SCHOOL_SUSPENDED";
    AuditAction["SCHOOL_UPDATED"] = "SCHOOL_UPDATED";
    AuditAction["BRANCH_CREATED"] = "BRANCH_CREATED";
    AuditAction["BRANCH_UPDATED"] = "BRANCH_UPDATED";
    AuditAction["BRANCH_MOVED"] = "BRANCH_MOVED";
    AuditAction["ADMIN_ASSIGNED"] = "ADMIN_ASSIGNED";
    AuditAction["ACCESS_CHANGED"] = "ACCESS_CHANGED";
    AuditAction["PERMISSION_CHANGED"] = "PERMISSION_CHANGED";
    AuditAction["TENANT_CONTEXT_CHANGED"] = "TENANT_CONTEXT_CHANGED";
    AuditAction["DATA_MIGRATION"] = "DATA_MIGRATION";
    AuditAction["PLATFORM_ACTION"] = "PLATFORM_ACTION";
    AuditAction["CRITICAL_CONFIG_CHANGED"] = "CRITICAL_CONFIG_CHANGED";
    AuditAction["EXCEPTIONAL_ACCESS_GRANTED"] = "EXCEPTIONAL_ACCESS_GRANTED";
    AuditAction["EXCEPTIONAL_ACCESS_REVOKED"] = "EXCEPTIONAL_ACCESS_REVOKED";
    AuditAction["EVENT_REPLAYED"] = "EVENT_REPLAYED";
    AuditAction["SCHEDULER_ADMIN_ACTION"] = "SCHEDULER_ADMIN_ACTION";
    AuditAction["FILE_UPLOADED"] = "FILE_UPLOADED";
    AuditAction["FILE_ACCESSED"] = "FILE_ACCESSED";
    AuditAction["FILE_DELETED"] = "FILE_DELETED";
})(AuditAction || (AuditAction = {}));
//# sourceMappingURL=enums.js.map