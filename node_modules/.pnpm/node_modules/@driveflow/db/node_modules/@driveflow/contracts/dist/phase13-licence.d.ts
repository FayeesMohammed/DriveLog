export declare enum LicenceApplicationType {
    LEARNER_LICENCE = "LEARNER_LICENCE",
    DRIVING_LICENCE = "DRIVING_LICENCE"
}
export declare enum LicenceApplicationSource {
    INTERNAL_WORKFLOW = "INTERNAL_WORKFLOW",
    ONBOARDED_EXISTING_LL = "ONBOARDED_EXISTING_LL",
    MIGRATION = "MIGRATION"
}
export declare enum LicenceApplicationStatus {
    DRAFT = "DRAFT",
    WAITING_LL_PERIOD = "WAITING_LL_PERIOD",
    DOCS_COLLECTED = "DOCS_COLLECTED",
    DOCS_VERIFIED = "DOCS_VERIFIED",
    READY_TO_SUBMIT = "READY_TO_SUBMIT",
    SUBMITTED_TO_RTO = "SUBMITTED_TO_RTO",
    CORRECTION_REQUIRED = "CORRECTION_REQUIRED",
    TEST_READY = "TEST_READY",
    TEST_SCHEDULED = "TEST_SCHEDULED",
    TEST_PASSED = "TEST_PASSED",
    LL_ISSUED = "LL_ISSUED",
    DL_ISSUED = "DL_ISSUED",
    EXPIRED = "EXPIRED",
    WITHDRAWN = "WITHDRAWN",
    REJECTED = "REJECTED"
}
export declare enum LLValidityStatus {
    NOT_YET_VALID = "NOT_YET_VALID",
    ACTIVE = "ACTIVE",
    EXPIRING_SOON = "EXPIRING_SOON",
    EXPIRING_TODAY = "EXPIRING_TODAY",
    EXPIRED = "EXPIRED",
    DATE_REQUIRES_VERIFICATION = "DATE_REQUIRES_VERIFICATION"
}
export declare enum DlWaitStatus {
    WAITING = "WAITING",
    ELIGIBLE_SOON = "ELIGIBLE_SOON",
    ELIGIBLE = "ELIGIBLE",
    EXPIRED_BEFORE_DL = "EXPIRED_BEFORE_DL",
    DATE_REQUIRES_VERIFICATION = "DATE_REQUIRES_VERIFICATION"
}
export declare enum DocumentRequirementStatus {
    MISSING = "MISSING",
    UPLOADED_PENDING_VERIFICATION = "UPLOADED_PENDING_VERIFICATION",
    VERIFIED = "VERIFIED",
    REJECTED = "REJECTED",
    WAIVED = "WAIVED"
}
export interface LicenceApplicationDocumentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly licenceApplicationId: string;
    readonly requiredDocumentCode: string;
    readonly studentDocumentId: string | null;
    readonly requirementStatus: DocumentRequirementStatus;
    readonly waiverReason: string | null;
}
export interface LicenceStatusHistoryDto {
    readonly id: string;
    readonly fromStatus: LicenceApplicationStatus | null;
    readonly toStatus: LicenceApplicationStatus;
    readonly changedById: string;
    readonly reason: string | null;
    readonly createdAtUtc: string;
}
export interface LLValidityRecordDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly licenceApplicationId: string | null;
    readonly vehicleCategories: readonly string[];
    readonly llNumber: string | null;
    readonly llDocumentId: string | null;
    readonly issueDate: string | null;
    readonly validFrom: string | null;
    readonly validUntil: string | null;
    readonly licenceRuleVersionId: string;
    readonly isDateDerived: boolean;
    readonly validityStatus: LLValidityStatus;
    readonly daysUntilExpiry: number | null;
    readonly dlEligibleFromDate: string | null;
    readonly daysUntilDlEligible: number | null;
    readonly dlWaitStatus: DlWaitStatus;
    readonly recordSource: 'ISSUED_VIA_APP' | 'STUDENT_ONBOARDED_HAS_LL' | 'MIGRATION';
}
export interface LicenceApplicationDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly applicationType: LicenceApplicationType;
    readonly vehicleCategory: string;
    readonly licenceRuleVersionId: string;
    readonly source: LicenceApplicationSource;
    readonly status: LicenceApplicationStatus;
    readonly prerequisiteLlRecordId: string | null;
    readonly rtoOfficeName: string | null;
    readonly rtoApplicationRef: string | null;
    readonly rtoSubmissionDate: string | null;
    readonly rtoAppointmentRef: string | null;
    readonly rtoAppointmentDate: string | null;
    readonly governmentFeePaymentRef: string | null;
    readonly documents: readonly LicenceApplicationDocumentDto[];
    readonly history: readonly LicenceStatusHistoryDto[];
    readonly createdAtUtc: string;
    readonly updatedAtUtc: string;
}
export interface LicencePipelineSummaryDto {
    readonly applicationType: LicenceApplicationType;
    readonly stageCounts: Readonly<Record<string, number>>;
    readonly applications: readonly LicenceApplicationDto[];
}
//# sourceMappingURL=phase13-licence.d.ts.map