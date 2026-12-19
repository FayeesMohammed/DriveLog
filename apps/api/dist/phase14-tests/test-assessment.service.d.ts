import { DueBeforeTestGateStatus, ExtraLessonRecommendationDto, ExtraLessonSourceType, ExtraLessonStatus, IAuditLogService, IIdempotencyService, IInternalAssessmentLookupPort, IOutboxService, IPaymentGateEligibilityPort, IPractisedVehicleHistoryPort, InternalDrivingAssessmentDto, OfficialLicenceTestDto, OfficialTestGateCheckDto, OfficialTestResult, OfficialTestType, Phase14AssessmentOutcome, Phase14InternalAssessmentSummaryDto, PostPassWorkflowLogDto, SchoolOperationContext, TransmissionType } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { LicenceRulesService } from '../phase3-settings/licence-rules.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { CourseCatalogService } from '../phase4-courses/course-catalog.service.js';
import { SchedulingService } from '../phase9-scheduling/scheduling.service.js';
import { LicenceApplicationService } from '../phase13-licence/licence-application.service.js';
export declare class Phase14TestError extends Error {
    constructor(message: string);
}
export declare class Phase14TestService implements IInternalAssessmentLookupPort {
    private readonly authz;
    private readonly settingsService;
    private readonly licenceRulesService;
    private readonly courseCatalog;
    private readonly schedulingService;
    private readonly practisedVehiclePort;
    private readonly licenceAppService;
    private readonly paymentGatePort;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly assessments;
    private readonly officialTests;
    private readonly extraLessons;
    private readonly postPassLogs;
    private readonly postPassUniqueKeys;
    constructor(authz: AuthorizationService, settingsService: SchoolSettingsService, licenceRulesService: LicenceRulesService, courseCatalog: CourseCatalogService, schedulingService: SchedulingService, practisedVehiclePort: IPractisedVehicleHistoryPort, licenceAppService: LicenceApplicationService, paymentGatePort: IPaymentGateEligibilityPort, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    getLatestInternalAssessment(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string;
    }): Promise<Phase14InternalAssessmentSummaryDto | null>;
    recordInternalAssessment(ctx: SchoolOperationContext, input: {
        branchId: string;
        studentId: string;
        enrollmentId?: string | null;
        sourceProductId?: string | null;
        instructorId: string;
        vehicleCategory: string;
        transmissionType: TransmissionType;
        vehicleId?: string | null;
        linkedSessionId?: string | null;
        assessedAtUtc?: string;
        skillRubricSnapshotJson?: Record<string, unknown>;
        outcome: Phase14AssessmentOutcome;
        readinessNotes?: string | null;
        recommendedExtraLessons?: number;
        recommendedFocusAreas?: readonly string[];
        idempotencyKey: string;
    }): Promise<InternalDrivingAssessmentDto>;
    listInternalAssessments(ctx: SchoolOperationContext, filter?: {
        studentId?: string;
        branchId?: string;
    }): Promise<InternalDrivingAssessmentDto[]>;
    checkOfficialTestGate(ctx: SchoolOperationContext, params: {
        branchId: string;
        studentId: string;
        enrollmentId?: string | null;
        licenceApplicationId: string;
        prerequisiteLlRecordId?: string | null;
        testType: OfficialTestType;
        vehicleCategory: string;
        scheduledDateIso?: string;
    }): Promise<OfficialTestGateCheckDto>;
    scheduleOfficialTest(ctx: SchoolOperationContext, input: {
        branchId: string;
        studentId: string;
        enrollmentId?: string | null;
        licenceApplicationId: string;
        prerequisiteLlRecordId?: string | null;
        testType: OfficialTestType;
        vehicleCategory: string;
        rtoOfficeName?: string | null;
        rtoAppointmentRef?: string | null;
        scheduledAtUtc: string;
        requestTestVehicle?: boolean;
        testVehicleEndAtUtc?: string;
        preferredVehicleId?: string | null;
        testVehicleReservationId?: string | null;
        overridePaymentGate?: boolean;
        overrideReason?: string | null;
        idempotencyKey: string;
    }): Promise<OfficialLicenceTestDto>;
    recordOfficialTestResult(ctx: SchoolOperationContext, input: {
        testId: string;
        officialResult: OfficialTestResult;
        conductedAtUtc?: string;
        evidenceDocumentId?: string | null;
        remarks?: string | null;
        sourceProductId?: string | null;
    }): Promise<OfficialLicenceTestDto>;
    private maybeEmitPostPass;
    createExtraLessonRecommendation(ctx: SchoolOperationContext, input: {
        branchId: string;
        studentId: string;
        enrollmentId?: string | null;
        sourceType: ExtraLessonSourceType;
        sourceRecordId: string;
        recommendedLessonCount: number;
        vehicleCategory: string;
        transmissionType: TransmissionType;
        focusNotes?: string | null;
        pricingProductId?: string | null;
    }): Promise<ExtraLessonRecommendationDto>;
    updateExtraLessonRecommendation(ctx: SchoolOperationContext, input: {
        recommendationId: string;
        status: ExtraLessonStatus;
        linkedPurchaseId?: string | null;
        linkedBookingIds?: readonly string[];
    }): Promise<ExtraLessonRecommendationDto>;
    listOfficialTests(ctx: SchoolOperationContext, filter?: {
        testType?: OfficialTestType;
        studentId?: string;
        gateStatus?: DueBeforeTestGateStatus;
    }): Promise<OfficialLicenceTestDto[]>;
    listPostPassLogs(schoolId: string): PostPassWorkflowLogDto[];
}
//# sourceMappingURL=test-assessment.service.d.ts.map