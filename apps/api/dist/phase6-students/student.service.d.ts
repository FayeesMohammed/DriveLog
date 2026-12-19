import { ExistingLicenceStatus, GuardianLinkFlag, GuardianProfileDto, GuardianStudentLinkDto, IAuditLogService, IFileStorageService, IGuardianLinkLookupPort, IOutboxService, ISearchProvider, IStudentProfilePort, InstructorGenderPreference, SchoolOperationContext, ScopePredicate, SearchResultItem, StudentDocumentDto, StudentProfileDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class StudentProfileService implements IStudentProfilePort, IGuardianLinkLookupPort {
    private readonly authz;
    private readonly fileStorage;
    private readonly auditLog;
    private readonly outbox;
    private readonly students;
    private readonly guardians;
    private readonly links;
    private readonly documents;
    private regSeq;
    constructor(authz: AuthorizationService, fileStorage: IFileStorageService, auditLog: IAuditLogService, outbox: IOutboxService);
    private findSharedPhoneIds;
    createStudent(ctx: SchoolOperationContext, input: {
        preferredBranchId: string;
        fullName: string;
        phone?: string | null;
        email?: string | null;
        dateOfBirth?: string | null;
        homeAddress?: string | null;
        preferredPickupLocation?: string | null;
        preferredInstructorGender?: InstructorGenderPreference;
        preferredTimeWindow?: string | null;
        existingLicenceStatus?: ExistingLicenceStatus;
        existingLicenceNumber?: string | null;
        existingLicenceExpiryDate?: string | null;
    }): Promise<StudentProfileDto>;
    findOrCreateStudentFromAdmission(ctx: SchoolOperationContext, input: {
        schoolId: string;
        preferredBranchId: string;
        fullName: string;
        phoneE164: string;
        email: string | null;
        dateOfBirth: string | null;
        homeAddress: string | null;
        preferredPickupLocation: string | null;
        preferredInstructorGender: InstructorGenderPreference;
        preferredTimeWindow: string | null;
        existingLicenceStatus: ExistingLicenceStatus;
        existingLicenceNumber: string | null;
        existingLicenceExpiryDate: string | null;
    }): Promise<{
        studentId: string;
    }>;
    private createStudentInternal;
    linkGuardian(ctx: SchoolOperationContext, params: {
        studentId: string;
        guardianUserId?: string | null;
        fullName: string;
        phone: string;
        email?: string | null;
        relationshipLabel: string;
        flags?: readonly GuardianLinkFlag[];
        recordMinorConsent?: boolean;
    }): Promise<{
        guardian: GuardianProfileDto;
        link: GuardianStudentLinkDto;
    }>;
    getLinkedStudents(params: {
        schoolId: string;
        guardianUserId: string;
        requiredFlag?: GuardianLinkFlag;
    }): Promise<readonly {
        studentId: string;
        enabled: boolean;
        flags: readonly GuardianLinkFlag[];
    }[]>;
    uploadStudentDocument(ctx: SchoolOperationContext, params: {
        studentId: string;
        documentType: string;
        originalFilename: string;
        declaredContentType: string;
        content: Uint8Array;
    }): Promise<StudentDocumentDto>;
    verifyDocument(ctx: SchoolOperationContext, documentId: string, decision: 'VERIFIED' | 'REJECTED', rejectionReason?: string | null): Promise<StudentDocumentDto>;
    getStudent(schoolId: string, studentId: string): StudentProfileDto | null;
    listScopedStudents(scope: ScopePredicate): StudentProfileDto[];
}
export declare class StudentSearchProvider implements ISearchProvider {
    private readonly studentService;
    readonly type = "STUDENT";
    readonly requiredPermission = "CAN_VIEW_STUDENTS";
    constructor(studentService: StudentProfileService);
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
//# sourceMappingURL=student.service.d.ts.map