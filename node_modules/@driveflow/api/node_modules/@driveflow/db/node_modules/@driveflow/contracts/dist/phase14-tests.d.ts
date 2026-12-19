import { Phase14AssessmentOutcome } from './phase11-progress.js';
import { PostPassTrigger } from './phase3-settings.js';
import { TransmissionType } from './phase4-courses.js';
export declare enum OfficialTestType {
    LL_ONLINE_THEORY = "LL_ONLINE_THEORY",
    DL_PRACTICAL = "DL_PRACTICAL"
}
export declare enum DueBeforeTestGateStatus {
    NOT_APPLICABLE = "NOT_APPLICABLE",
    CLEAR = "CLEAR",
    WARNED_PROCEEDED = "WARNED_PROCEEDED",
    BLOCKED = "BLOCKED",
    ADMIN_OVERRIDDEN = "ADMIN_OVERRIDDEN"
}
export declare enum OfficialTestResult {
    PENDING = "PENDING",
    PASS = "PASS",
    FAIL = "FAIL",
    ABSENT = "ABSENT",
    CANCELLED = "CANCELLED",
    POSTPONED = "POSTPONED",
    DISQUALIFIED = "DISQUALIFIED"
}
export declare enum ExtraLessonSourceType {
    INTERNAL_ASSESSMENT = "INTERNAL_ASSESSMENT",
    OFFICIAL_DL_FAIL = "OFFICIAL_DL_FAIL",
    OFFICIAL_LL_FAIL = "OFFICIAL_LL_FAIL",
    INSTRUCTOR_MANUAL = "INSTRUCTOR_MANUAL"
}
export declare enum ExtraLessonStatus {
    SUGGESTED = "SUGGESTED",
    ACCEPTED_PENDING_PAYMENT = "ACCEPTED_PENDING_PAYMENT",
    BOOKED = "BOOKED",
    COMPLETED = "COMPLETED",
    DECLINED = "DECLINED",
    CANCELLED = "CANCELLED"
}
export interface InternalDrivingAssessmentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly instructorId: string;
    readonly vehicleCategory: string;
    readonly transmissionType: TransmissionType;
    readonly vehicleId: string | null;
    readonly linkedSessionId: string | null;
    readonly assessedAtUtc: string;
    readonly skillRubricSnapshotJson: Record<string, unknown>;
    readonly outcome: Phase14AssessmentOutcome;
    readonly readinessNotes: string | null;
    readonly recommendedExtraLessons: number;
    readonly recommendedFocusAreas: readonly string[];
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface OfficialLicenceTestDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly licenceApplicationId: string;
    readonly prerequisiteLlRecordId: string | null;
    readonly testType: OfficialTestType;
    readonly vehicleCategory: string;
    readonly attemptNumber: number;
    readonly rtoOfficeName: string | null;
    readonly rtoAppointmentRef: string | null;
    readonly scheduledAtUtc: string;
    readonly conductedAtUtc: string | null;
    readonly testVehicleReservationId: string | null;
    readonly preferredSameVehicleId: string | null;
    readonly dueBeforeTestGateStatus: DueBeforeTestGateStatus;
    readonly dueBeforeTestOverrideReason: string | null;
    readonly officialResult: OfficialTestResult;
    readonly nextEligibleRetestDate: string | null;
    readonly resultRecordedById: string | null;
    readonly resultRecordedAtUtc: string | null;
    readonly evidenceDocumentId: string | null;
    readonly remarks: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface ExtraLessonRecommendationDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly sourceType: ExtraLessonSourceType;
    readonly sourceRecordId: string;
    readonly recommendedLessonCount: number;
    readonly vehicleCategory: string;
    readonly transmissionType: TransmissionType;
    readonly focusNotes: string | null;
    readonly pricingProductId: string | null;
    readonly status: ExtraLessonStatus;
    readonly linkedPurchaseId: string | null;
    readonly linkedBookingIds: readonly string[];
    readonly recommendedById: string;
    readonly resolvedById: string | null;
    readonly resolvedAtUtc: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface PostPassWorkflowLogDto {
    readonly id: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly triggerType: PostPassTrigger;
    readonly sourceRecordType: 'INTERNAL_ASSESSMENT' | 'OFFICIAL_LL_TEST' | 'OFFICIAL_DL_TEST';
    readonly sourceRecordId: string;
    readonly reviewRequestUrlSnapshot: string | null;
    readonly offerNextCourseOnPassSnapshot: boolean;
    readonly nextCoursePathwayIds: readonly string[];
    readonly emittedAtUtc: string;
}
export interface DueBeforeTestEligibilityResult {
    readonly hasUnpaidDueBeforeTest: boolean;
    readonly unpaidAmount: string;
    readonly currency: string;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 15)
 * Evaluates unpaid `dueBeforeTest` fee components before official tests.
 */
export interface IPaymentGateEligibilityPort {
    checkDueBeforeTestEligibility(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string | null;
    }): Promise<DueBeforeTestEligibilityResult>;
}
export interface OfficialTestGateCheckDto {
    readonly eligibleToSchedule: boolean;
    readonly gateStatus: DueBeforeTestGateStatus;
    readonly unpaidAmount: string;
    readonly currency: string;
    readonly blockers: readonly string[];
}
//# sourceMappingURL=phase14-tests.d.ts.map