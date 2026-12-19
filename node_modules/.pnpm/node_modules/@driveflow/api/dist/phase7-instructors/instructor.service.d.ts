import { EmploymentType, IAssignmentLookupPort, IAuditLogService, IOutboxService, ISearchProvider, InstructorAvailabilityDto, InstructorGender, InstructorHandoverDto, InstructorLeaveRequestDto, InstructorProfileDto, InstructorQualificationDto, InstructorShiftDto, QualificationVerificationStatus, SchoolOperationContext, ScopePredicate, SearchResultItem, StudentInstructorAssignmentDto, TransmissionType } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class InstructorError extends Error {
    constructor(message: string);
}
export declare class InstructorService implements IAssignmentLookupPort {
    private readonly platformStore;
    private readonly authz;
    private readonly auditLog;
    private readonly outbox;
    private readonly instructors;
    private readonly qualifications;
    private readonly assignments;
    private readonly handovers;
    private readonly shifts;
    private readonly leaves;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateBranches;
    createInstructor(ctx: SchoolOperationContext, input: {
        userId: string;
        employeeId: string;
        fullName: string;
        branchIds: readonly string[];
        joiningDate: string;
        employmentType?: EmploymentType;
        gender?: InstructorGender | null;
        vehicleCategoriesTaught: readonly string[];
        licenceCategoriesTaught?: readonly string[];
        transmissionsTaught: readonly TransmissionType[];
        languagesSpoken?: readonly string[];
    }): Promise<InstructorProfileDto>;
    addQualification(ctx: SchoolOperationContext, params: {
        instructorId: string;
        name: string;
        certificateNumber: string;
        issuingAuthority: string;
        licenceCategoryCode?: string | null;
        issueDate: string;
        expiryDate: string;
        isMandatory?: boolean;
        fileRef?: string | null;
    }): Promise<InstructorQualificationDto>;
    verifyQualification(ctx: SchoolOperationContext, instructorId: string, qualificationId: string, status: QualificationVerificationStatus): Promise<InstructorQualificationDto>;
    assignPrimaryInstructor(ctx: SchoolOperationContext, params: {
        studentId: string;
        instructorId: string;
        startDate: string;
        reason?: string | null;
    }): Promise<StudentInstructorAssignmentDto>;
    completeHandover(ctx: SchoolOperationContext, params: {
        studentId: string;
        previousInstructorId: string;
        newInstructorId: string;
        effectiveAt: string;
        reason: string;
        notes?: string | null;
        enrollmentId?: string | null;
    }): Promise<InstructorHandoverDto>;
    addShift(ctx: SchoolOperationContext, input: {
        branchId: string;
        instructorId: string;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        breakMinutes?: number;
        effectiveFrom: string;
        effectiveTo?: string | null;
    }): Promise<InstructorShiftDto>;
    /**
     * Urgent same-day sick call / mark-unavailable-today operational shortcut.
     * Immediately marks emergency APPROVED sick leave and emits CRITICAL INSTRUCTOR_UNAVAILABLE_URGENT.
     */
    markUrgentSameDayUnavailable(ctx: SchoolOperationContext, params: {
        instructorId: string;
        date: string;
        startTime?: string | null;
        endTime?: string | null;
        reason: string;
    }): Promise<InstructorLeaveRequestDto>;
    /**
     * Authoritative availability contract consumed by Phase 9.
     */
    getAvailabilityForBooking(schoolId: string, instructorId: string, asOfDate?: Date): InstructorAvailabilityDto | null;
    getAssignedStudentIds(params: {
        schoolId: string;
        instructorUserId: string;
    }): Promise<readonly string[]>;
    listInstructors(schoolId: string): InstructorProfileDto[];
}
export declare class InstructorSearchProvider implements ISearchProvider {
    private readonly instructorService;
    readonly type = "INSTRUCTOR";
    readonly requiredPermission = "CAN_VIEW_INSTRUCTORS";
    constructor(instructorService: InstructorService);
    search(params: {
        ctx: SchoolOperationContext;
        query: string;
        scope: ScopePredicate;
        page: number;
        pageSize: number;
    }): Promise<{
        items: readonly SearchResultItem[];
        total: number;
    }>;
}
//# sourceMappingURL=instructor.service.d.ts.map