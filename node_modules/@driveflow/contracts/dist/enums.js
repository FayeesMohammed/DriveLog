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
    AuditAction["LOGIN_SUCCEEDED"] = "LOGIN_SUCCEEDED";
    AuditAction["LOGIN_FAILED"] = "LOGIN_FAILED";
    AuditAction["OTP_ISSUED"] = "OTP_ISSUED";
    AuditAction["OTP_VERIFIED"] = "OTP_VERIFIED";
    AuditAction["OTP_FAILED"] = "OTP_FAILED";
    AuditAction["ACCOUNT_LOCKED"] = "ACCOUNT_LOCKED";
    AuditAction["MFA_ENROLLED"] = "MFA_ENROLLED";
    AuditAction["MFA_VERIFIED"] = "MFA_VERIFIED";
    AuditAction["REFRESH_REUSE_DETECTED"] = "REFRESH_REUSE_DETECTED";
    AuditAction["SESSION_REVOKED"] = "SESSION_REVOKED";
    AuditAction["PASSWORD_RESET_REQUESTED"] = "PASSWORD_RESET_REQUESTED";
    AuditAction["PASSWORD_RESET_COMPLETED"] = "PASSWORD_RESET_COMPLETED";
    AuditAction["INVITATION_CREATED"] = "INVITATION_CREATED";
    AuditAction["INVITATION_ACCEPTED"] = "INVITATION_ACCEPTED";
    AuditAction["ROLE_UPDATED"] = "ROLE_UPDATED";
    AuditAction["SOD_WAIVER_CREATED"] = "SOD_WAIVER_CREATED";
    AuditAction["SOD_WAIVER_USED"] = "SOD_WAIVER_USED";
    AuditAction["EXCEPTIONAL_ACCESS_REQUESTED"] = "EXCEPTIONAL_ACCESS_REQUESTED";
    AuditAction["EXCEPTIONAL_ACCESS_APPROVED"] = "EXCEPTIONAL_ACCESS_APPROVED";
    AuditAction["AUTHORIZATION_DENIED_SENSITIVE"] = "AUTHORIZATION_DENIED_SENSITIVE";
})(AuditAction || (AuditAction = {}));
export var MembershipKind;
(function (MembershipKind) {
    MembershipKind["STAFF"] = "STAFF";
    MembershipKind["STUDENT"] = "STUDENT";
    MembershipKind["GUARDIAN"] = "GUARDIAN";
})(MembershipKind || (MembershipKind = {}));
export var AccountStatus;
(function (AccountStatus) {
    AccountStatus["PROVISIONED"] = "PROVISIONED";
    AccountStatus["INVITED"] = "INVITED";
    AccountStatus["ACTIVE"] = "ACTIVE";
    AccountStatus["SUSPENDED"] = "SUSPENDED";
    AccountStatus["DEACTIVATED"] = "DEACTIVATED";
})(AccountStatus || (AccountStatus = {}));
export var ProfileType;
(function (ProfileType) {
    ProfileType["STUDENT"] = "STUDENT";
    ProfileType["INSTRUCTOR"] = "INSTRUCTOR";
    ProfileType["GUARDIAN"] = "GUARDIAN";
})(ProfileType || (ProfileType = {}));
export var OtpPurpose;
(function (OtpPurpose) {
    OtpPurpose["LOGIN"] = "LOGIN";
    OtpPurpose["INVITE_ACCEPT"] = "INVITE_ACCEPT";
    OtpPurpose["RECOVERY"] = "RECOVERY";
})(OtpPurpose || (OtpPurpose = {}));
export var PermissionAudience;
(function (PermissionAudience) {
    PermissionAudience["PLATFORM"] = "PLATFORM";
    PermissionAudience["STAFF"] = "STAFF";
    PermissionAudience["SELF_SERVICE"] = "SELF_SERVICE";
})(PermissionAudience || (PermissionAudience = {}));
export var PermissionRisk;
(function (PermissionRisk) {
    PermissionRisk["LOW"] = "LOW";
    PermissionRisk["MEDIUM"] = "MEDIUM";
    PermissionRisk["HIGH"] = "HIGH";
    PermissionRisk["CRITICAL"] = "CRITICAL";
})(PermissionRisk || (PermissionRisk = {}));
export var PermissionStatus;
(function (PermissionStatus) {
    PermissionStatus["ACTIVE"] = "ACTIVE";
    PermissionStatus["DEPRECATED"] = "DEPRECATED";
    PermissionStatus["REMOVED"] = "REMOVED";
})(PermissionStatus || (PermissionStatus = {}));
export var ScopeKind;
(function (ScopeKind) {
    ScopeKind["SCHOOL"] = "SCHOOL";
    ScopeKind["BRANCH"] = "BRANCH";
    ScopeKind["OWN"] = "OWN";
    ScopeKind["ASSIGNED"] = "ASSIGNED";
    ScopeKind["LINKED"] = "LINKED";
})(ScopeKind || (ScopeKind = {}));
export var BranchRestrictionMode;
(function (BranchRestrictionMode) {
    BranchRestrictionMode["ALL_BRANCHES"] = "ALL_BRANCHES";
    BranchRestrictionMode["SELECTED"] = "SELECTED";
})(BranchRestrictionMode || (BranchRestrictionMode = {}));
export var SystemRoleKey;
(function (SystemRoleKey) {
    SystemRoleKey["ADMIN"] = "ADMIN";
    SystemRoleKey["INSTRUCTOR"] = "INSTRUCTOR";
    SystemRoleKey["OFFICE_STAFF"] = "OFFICE_STAFF";
    SystemRoleKey["STUDENT"] = "STUDENT";
    SystemRoleKey["PARENT"] = "PARENT";
    SystemRoleKey["BRANCH_MANAGER"] = "BRANCH_MANAGER";
    SystemRoleKey["FRONT_DESK"] = "FRONT_DESK";
    SystemRoleKey["ACCOUNTS"] = "ACCOUNTS";
    SystemRoleKey["LICENCE_COORDINATOR"] = "LICENCE_COORDINATOR";
})(SystemRoleKey || (SystemRoleKey = {}));
export var GuardianLinkFlag;
(function (GuardianLinkFlag) {
    GuardianLinkFlag["VIEW_TRAINING"] = "VIEW_TRAINING";
    GuardianLinkFlag["VIEW_FINANCIALS"] = "VIEW_FINANCIALS";
    GuardianLinkFlag["MANAGE_BOOKINGS"] = "MANAGE_BOOKINGS";
    GuardianLinkFlag["RECEIVE_NOTIFICATIONS"] = "RECEIVE_NOTIFICATIONS";
})(GuardianLinkFlag || (GuardianLinkFlag = {}));
export var SoDRuleKey;
(function (SoDRuleKey) {
    SoDRuleKey["REFUND"] = "REFUND";
    SoDRuleKey["EXPENSE"] = "EXPENSE";
    SoDRuleKey["OUTGOING_PAYMENT"] = "OUTGOING_PAYMENT";
    SoDRuleKey["DISBURSEMENT"] = "DISBURSEMENT";
    SoDRuleKey["PAYROLL_APPROVAL"] = "PAYROLL_APPROVAL";
    SoDRuleKey["PAYOUT_AGREEMENT"] = "PAYOUT_AGREEMENT";
    SoDRuleKey["FINANCIAL_ADJUSTMENT"] = "FINANCIAL_ADJUSTMENT";
    SoDRuleKey["PAYMENT_VERIFICATION"] = "PAYMENT_VERIFICATION";
    SoDRuleKey["OPENING_BALANCE"] = "OPENING_BALANCE";
    SoDRuleKey["MIGRATION"] = "MIGRATION";
    SoDRuleKey["LICENCE_RULE"] = "LICENCE_RULE";
    SoDRuleKey["PERMISSION_GRANT"] = "PERMISSION_GRANT";
    SoDRuleKey["EXCEPTIONAL_ACCESS"] = "EXCEPTIONAL_ACCESS";
})(SoDRuleKey || (SoDRuleKey = {}));
export var StudentAccountProvisioningMode;
(function (StudentAccountProvisioningMode) {
    StudentAccountProvisioningMode["MANUAL"] = "MANUAL";
    StudentAccountProvisioningMode["ON_ENROLLMENT"] = "ON_ENROLLMENT";
})(StudentAccountProvisioningMode || (StudentAccountProvisioningMode = {}));
//# sourceMappingURL=enums.js.map