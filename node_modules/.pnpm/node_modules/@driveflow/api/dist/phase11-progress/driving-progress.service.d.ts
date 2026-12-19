import { DrivingProgressDto, DrivingProgressFeedbackDto, DrivingSkillAssessmentDto, DrivingSkillDefinitionVersionDto, FeedbackVisibility, GuardianProgressViewDto, IAuditLogService, IGuardianLinkLookupPort, IIdempotencyService, IInternalAssessmentLookupPort, IOutboxService, InstructorQuickGlanceDto, SchoolOperationContext, SkillProficiencyLevel } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class DrivingProgressService {
    private readonly authz;
    private readonly guardianLinks;
    private readonly internalAssessments;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly skillVersions;
    private readonly progressRecords;
    private readonly assessments;
    private readonly feedbacks;
    constructor(authz: AuthorizationService, guardianLinks: IGuardianLinkLookupPort, internalAssessments: IInternalAssessmentLookupPort, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    publishSkillVersion(ctx: SchoolOperationContext, params: {
        skillId?: string;
        categoryName: string;
        skillName: string;
        vehicleCategory: string;
        minimumRequiredProficiency?: SkillProficiencyLevel;
    }): Promise<DrivingSkillDefinitionVersionDto>;
    initializeProgressForEnrollment(ctx: SchoolOperationContext, params: {
        branchId: string;
        studentId: string;
        enrollmentId: string;
        totalPlannedLessons: number;
    }): Promise<DrivingProgressDto>;
    /**
     * Append-only skill assessment; preserves instructorId permanently even after handover.
     */
    recordSkillAssessment(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        progressId: string;
        skillId: string;
        instructorId: string;
        phase10ExecutionId: string;
        proficiencyLevel: SkillProficiencyLevel;
        observationNotes?: string | null;
    }): Promise<DrivingSkillAssessmentDto>;
    addFeedback(ctx: SchoolOperationContext, params: {
        progressId: string;
        instructorId: string;
        visibility: FeedbackVisibility;
        message: string;
    }): Promise<DrivingProgressFeedbackDto>;
    incrementCompletedLesson(ctx: SchoolOperationContext, progressId: string): Promise<DrivingProgressDto>;
    private recomputeReadiness;
    private getLatestSkillLevels;
    /**
     * Instructor Quick-Glance View: accessible to primary OR covering/substitute instructors.
     */
    getInstructorQuickGlance(ctx: SchoolOperationContext, progressId: string): Promise<InstructorQuickGlanceDto>;
    /**
     * Guardian Progress Dashboard: strictly gated by Phase 6 link + VIEW_TRAINING/progress flag,
     * and strictly excludes INTERNAL_STAFF notes.
     */
    getGuardianProgressView(ctx: SchoolOperationContext, progressId: string): Promise<GuardianProgressViewDto>;
}
//# sourceMappingURL=driving-progress.service.d.ts.map