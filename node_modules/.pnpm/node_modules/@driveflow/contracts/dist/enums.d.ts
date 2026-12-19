/**
 * Central shared enums for DriveLog / DriveFlow.
 * Synchronized with docs/architecture/enum-registry.md.
 */
export declare enum SchoolStatus {
    PENDING_SETUP = "PENDING_SETUP",
    ACTIVE = "ACTIVE",
    SUSPENDED = "SUSPENDED",
    ARCHIVED = "ARCHIVED"
}
export declare enum BranchStatus {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
    ARCHIVED = "ARCHIVED"
}
export declare enum PlatformRole {
    PLATFORM_SUPER_ADMIN = "PLATFORM_SUPER_ADMIN",
    PLATFORM_OPERATOR = "PLATFORM_OPERATOR",
    PLATFORM_AUDITOR = "PLATFORM_AUDITOR"
}
export declare enum SchoolRole {
    SCHOOL_ADMIN = "SCHOOL_ADMIN",
    BRANCH_MANAGER = "BRANCH_MANAGER",
    INSTRUCTOR = "INSTRUCTOR",
    STAFF = "STAFF",
    STUDENT = "STUDENT",
    GUARDIAN = "GUARDIAN"
}
export declare enum OperationSource {
    API = "API",
    JOB = "JOB",
    EVENT = "EVENT",
    MIGRATION = "MIGRATION",
    PLATFORM = "PLATFORM"
}
export declare enum PriorityClass {
    CRITICAL = "CRITICAL",
    NORMAL = "NORMAL",
    LOW = "LOW"
}
export declare enum EventProcessingStatus {
    PENDING = "PENDING",
    PROCESSING = "PROCESSING",
    PROCESSED = "PROCESSED",
    FAILED = "FAILED",
    DEAD_LETTERED = "DEAD_LETTERED"
}
export declare enum ScheduledJobStatus {
    SCHEDULED = "SCHEDULED",
    RUNNING = "RUNNING",
    COMPLETED = "COMPLETED",
    FAILED = "FAILED",
    CANCELLED = "CANCELLED"
}
export declare enum IdempotencyStatus {
    IN_PROGRESS = "IN_PROGRESS",
    COMPLETED = "COMPLETED",
    FAILED = "FAILED"
}
export declare enum Provenance {
    NATIVE = "NATIVE",
    IMPORTED = "IMPORTED"
}
export declare enum OfflineRequestState {
    PENDING_LOCAL = "PENDING_LOCAL",
    CONFIRMED = "CONFIRMED",
    FAILED = "FAILED"
}
export declare enum SettingScope {
    PLATFORM = "PLATFORM",
    SCHOOL = "SCHOOL",
    BRANCH = "BRANCH"
}
export declare enum ExceptionalAccessStatus {
    ACTIVE = "ACTIVE",
    EXPIRED = "EXPIRED",
    REVOKED = "REVOKED"
}
export declare enum AuditAction {
    SCHOOL_CREATED = "SCHOOL_CREATED",
    SCHOOL_ACTIVATED = "SCHOOL_ACTIVATED",
    SCHOOL_SUSPENDED = "SCHOOL_SUSPENDED",
    SCHOOL_UPDATED = "SCHOOL_UPDATED",
    BRANCH_CREATED = "BRANCH_CREATED",
    BRANCH_UPDATED = "BRANCH_UPDATED",
    BRANCH_MOVED = "BRANCH_MOVED",
    ADMIN_ASSIGNED = "ADMIN_ASSIGNED",
    ACCESS_CHANGED = "ACCESS_CHANGED",
    PERMISSION_CHANGED = "PERMISSION_CHANGED",
    TENANT_CONTEXT_CHANGED = "TENANT_CONTEXT_CHANGED",
    DATA_MIGRATION = "DATA_MIGRATION",
    PLATFORM_ACTION = "PLATFORM_ACTION",
    CRITICAL_CONFIG_CHANGED = "CRITICAL_CONFIG_CHANGED",
    EXCEPTIONAL_ACCESS_GRANTED = "EXCEPTIONAL_ACCESS_GRANTED",
    EXCEPTIONAL_ACCESS_REVOKED = "EXCEPTIONAL_ACCESS_REVOKED",
    EVENT_REPLAYED = "EVENT_REPLAYED",
    SCHEDULER_ADMIN_ACTION = "SCHEDULER_ADMIN_ACTION",
    FILE_UPLOADED = "FILE_UPLOADED",
    FILE_ACCESSED = "FILE_ACCESSED",
    FILE_DELETED = "FILE_DELETED"
}
//# sourceMappingURL=enums.d.ts.map