export type ResolvedSettingScope = 'BRANCH' | 'SCHOOL' | 'STARTER_DEFAULT';
export declare enum DepositMode {
    NONE = "NONE",
    PERCENTAGE = "PERCENTAGE",
    FIXED_AMOUNT = "FIXED_AMOUNT"
}
export declare enum BalanceDueMilestone {
    NONE = "NONE",
    BEFORE_FIRST_LESSON = "BEFORE_FIRST_LESSON",
    BEFORE_DL_TEST = "BEFORE_DL_TEST",
    FIXED_DAYS_AFTER_JOINING = "FIXED_DAYS_AFTER_JOINING"
}
export declare enum PaymentGateMode {
    NONE = "NONE",
    WARN = "WARN",
    BLOCK = "BLOCK"
}
export declare enum PinVerificationMode {
    DISABLED = "DISABLED",
    OPTIONAL = "OPTIONAL",
    REQUIRED = "REQUIRED"
}
export declare enum PinVerificationStage {
    PICKUP_ONLY = "PICKUP_ONLY",
    PICKUP_AND_DROPOFF = "PICKUP_AND_DROPOFF"
}
export declare enum VehicleDocEnforcementMode {
    DISABLED = "DISABLED",
    WARN = "WARN",
    BLOCK = "BLOCK"
}
export declare enum PostPassTrigger {
    DISABLED = "DISABLED",
    ON_INTERNAL_ASSESSMENT_PASS = "ON_INTERNAL_ASSESSMENT_PASS",
    ON_OFFICIAL_LL_PASS = "ON_OFFICIAL_LL_PASS",
    ON_OFFICIAL_DL_PASS = "ON_OFFICIAL_DL_PASS"
}
export declare enum CommunicationChannel {
    IN_APP = "IN_APP",
    EMAIL = "EMAIL",
    SMS = "SMS",
    WHATSAPP = "WHATSAPP"
}
export declare enum SessionOutcomeCode {
    COMPLETED = "COMPLETED",
    PARTIAL = "PARTIAL",
    INTERRUPTED = "INTERRUPTED",
    NO_SHOW = "NO_SHOW",
    CANCELLED_ON_TIME = "CANCELLED_ON_TIME",
    CANCELLED_LATE = "CANCELLED_LATE"
}
export declare enum EntitlementTreatment {
    CONSUME_FULL = "CONSUME_FULL",
    CONSUME_HALF = "CONSUME_HALF",
    RELEASE = "RELEASE",
    ADMIN_REVIEW = "ADMIN_REVIEW"
}
export declare enum BillingTreatment {
    STANDARD = "STANDARD",
    PRORATED = "PRORATED",
    NO_EXTRA_CHARGE = "NO_EXTRA_CHARGE",
    FULL_CHARGE = "FULL_CHARGE",
    PARTIAL_CHARGE = "PARTIAL_CHARGE"
}
export declare enum InstructorPayEligibility {
    YES = "YES",
    NO = "NO",
    FULL = "FULL",
    PRORATED = "PRORATED",
    PARTIAL = "PARTIAL",
    NONE = "NONE"
}
export interface SettingDefinition<T = unknown> {
    readonly key: string;
    readonly category: 'SCHEDULE' | 'BOOKING' | 'FEE_POLICY' | 'VERIFICATION_FLEET' | 'POST_PASS' | 'COMMUNICATION';
    readonly allowBranchOverride: boolean;
    readonly starterDefault: T;
    readonly isStarterDefaultLegalConfirm: boolean;
}
export interface ResolvedSetting<T = unknown> {
    readonly key: string;
    readonly value: T;
    readonly scope: ResolvedSettingScope;
    readonly version: number;
    readonly updatedAt: string;
    readonly isStarterDefault: boolean;
    readonly confirmBeforeGoingLive: boolean;
}
export declare const PHASE3_SETTING_DEFINITIONS: readonly SettingDefinition[];
export declare const SETTING_DEF_BY_KEY: Map<string, SettingDefinition<unknown>>;
export interface OperatingShiftDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly name: string;
    readonly startTime: string;
    readonly endTime: string;
    readonly isBreak: boolean;
}
export interface SchoolHolidayDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly date: string;
    readonly label: string;
    readonly isSpecialWorkingDay: boolean;
    readonly customShifts: Array<{
        name: string;
        startTime: string;
        endTime: string;
    }> | null;
}
export interface OutcomeMatrixRuleDto {
    readonly outcomeCode: SessionOutcomeCode;
    readonly entitlementTreatment: EntitlementTreatment;
    readonly billingTreatment: BillingTreatment;
    readonly instructorPayEligible: InstructorPayEligibility;
}
export interface SessionOutcomeMatrixVersionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly version: number;
    readonly isReferenced: boolean;
    readonly rules: readonly OutcomeMatrixRuleDto[];
    readonly createdBy: string;
    readonly createdAt: string;
}
export interface LicenceRuleVersionDto {
    readonly id: string;
    readonly templateId: string;
    readonly schoolId: string;
    readonly jurisdictionCode: string;
    readonly jurisdictionName: string;
    readonly licenceCategoryCode: string;
    readonly minAgeYears: number;
    readonly llValidityDays: number;
    readonly dlWaitAfterLlDays: number;
    readonly dlTestWaitAfterFailDays: number;
    readonly maxRetestAttempts: number | null;
    readonly expiryReminderLeadDays: readonly number[];
    readonly waitPeriodEndNotifyDays: readonly number[];
    readonly requiredDocuments: {
        readonly LL: readonly string[];
        readonly DL: readonly string[];
    };
    readonly effectiveFrom: string;
    readonly effectiveTo: string | null;
    readonly version: number;
    readonly isStarterDefault: boolean;
    readonly isReferenced: boolean;
    readonly confirmedBy: string | null;
    readonly confirmedAt: string | null;
}
//# sourceMappingURL=phase3-settings.d.ts.map