export declare enum SkillProficiencyLevel {
    NOT_INTRODUCED = "NOT_INTRODUCED",
    INTRODUCED = "INTRODUCED",
    DEVELOPING = "DEVELOPING",
    COMPETENT = "COMPETENT",
    PROFICIENT = "PROFICIENT"
}
export declare enum ReadinessStatus {
    NOT_STARTED = "NOT_STARTED",
    IN_PROGRESS = "IN_PROGRESS",
    REQUIRES_PRACTICE = "REQUIRES_PRACTICE",
    REVIEW_RECOMMENDED = "REVIEW_RECOMMENDED",
    READY_FOR_REVIEW = "READY_FOR_REVIEW"
}
export declare enum FeedbackVisibility {
    INTERNAL_STAFF = "INTERNAL_STAFF",
    STUDENT = "STUDENT",
    GUARDIAN = "GUARDIAN"
}
/**
 * Exact canonical outcome enum owned by Phase 14.
 * Phase 11 consumes this directly without remapping or creating a second enum.
 */
export declare enum Phase14AssessmentOutcome {
    PASS = "PASS",
    NEEDS_IMPROVEMENT = "NEEDS_IMPROVEMENT",
    INCOMPLETE = "INCOMPLETE",
    INCONCLUSIVE = "INCONCLUSIVE"
}
export interface DrivingSkillDefinitionVersionDto {
    readonly id: string;
    readonly skillId: string;
    readonly schoolId: string;
    readonly categoryName: string;
    readonly skillName: string;
    readonly vehicleCategory: string;
    readonly minimumRequiredProficiency: SkillProficiencyLevel;
    readonly versionNumber: number;
    readonly createdAtUtc: string;
}
export interface DrivingSkillAssessmentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly progressId: string;
    readonly studentId: string;
    readonly skillId: string;
    readonly skillVersion: number;
    /** Preserved permanently even after instructor handover */
    readonly instructorId: string;
    readonly phase10ExecutionId: string;
    readonly proficiencyLevel: SkillProficiencyLevel;
    readonly observationNotes: string | null;
    readonly assessedAtUtc: string;
}
export interface DrivingProgressFeedbackDto {
    readonly id: string;
    readonly schoolId: string;
    readonly progressId: string;
    readonly studentId: string;
    readonly instructorId: string;
    readonly visibility: FeedbackVisibility;
    readonly message: string;
    readonly createdAtUtc: string;
}
export interface Phase14InternalAssessmentSummaryDto {
    readonly assessmentId: string;
    readonly outcome: Phase14AssessmentOutcome;
    readonly assessedAtUtc: string;
    readonly assessorId: string;
    readonly summaryNotes: string | null;
}
export interface DrivingProgressDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly enrollmentId: string;
    readonly completedPracticalLessons: number;
    readonly totalPlannedLessons: number;
    readonly readinessStatus: ReadinessStatus;
    readonly latestInternalAssessment: Phase14InternalAssessmentSummaryDto | null;
    readonly updatedAtUtc: string;
}
export interface InstructorQuickGlanceDto {
    readonly progress: DrivingProgressDto;
    readonly weakSkills: readonly string[];
    readonly recentAssessments: readonly DrivingSkillAssessmentDto[];
    readonly visibleFeedback: readonly DrivingProgressFeedbackDto[];
}
export interface GuardianProgressViewDto {
    readonly progress: DrivingProgressDto;
    readonly weakSkills: readonly string[];
    readonly strongSkills: readonly string[];
    /** Strictly excludes INTERNAL_STAFF notes */
    readonly guardianFeedback: readonly DrivingProgressFeedbackDto[];
}
/**
 * PENDING_INTEGRATION (Owned by Phase 14)
 * Phase 11 reads internal assessment outcomes without owning or duplicating them.
 */
export interface IInternalAssessmentLookupPort {
    getLatestInternalAssessment(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string;
    }): Promise<Phase14InternalAssessmentSummaryDto | null>;
}
//# sourceMappingURL=phase11-progress.d.ts.map