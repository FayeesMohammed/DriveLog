import { AdmissionApplicationDto, AdmissionSignatureDto, EnrollmentRecordDto, ExistingLicenceStatus, IAuditLogService, IFileStorageService, IIdempotencyService, IInvoiceRequestPort, IOutboxService, IStudentProfilePort, InstructorGenderPreference, ProductType, SchoolOperationContext, SignatureSignerRole, StandalonePurchaseDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { CourseCatalogService } from '../phase4-courses/course-catalog.service.js';
import { EnquiryService } from './enquiry.service.js';
export declare class AdmissionError extends Error {
    constructor(message: string);
}
export declare class AdmissionService {
    private readonly authz;
    private readonly enquiryService;
    private readonly catalogService;
    private readonly fileStorage;
    private readonly studentPort;
    private readonly invoicePort;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly applications;
    private readonly enrollments;
    private readonly purchases;
    constructor(authz: AuthorizationService, enquiryService: EnquiryService, catalogService: CourseCatalogService, fileStorage: IFileStorageService, studentPort: IStudentProfilePort, invoicePort: IInvoiceRequestPort, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    /**
     * Zero re-entry conversion from an Enquiry into an AdmissionApplication.
     */
    createFromEnquiry(ctx: SchoolOperationContext, params: {
        enquiryId: string;
        targetProductId: string;
        targetProductType: ProductType;
        requiredDocumentTypes?: readonly string[];
        requiresGuardianSignature?: boolean;
    }): Promise<AdmissionApplicationDto>;
    attachVerifiedDocument(ctx: SchoolOperationContext, admissionId: string, documentType: string, phase6DocumentRef: string): Promise<AdmissionApplicationDto>;
    /**
     * Idempotent mobile touch signature capture stored in Phase 1 private file storage.
     */
    captureSignature(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        admissionApplicationId: string;
        termsVersion: string;
        signerName: string;
        signerRole: SignatureSignerRole;
        signatureMethod: 'TOUCH_PAD' | 'LINK_SIGN';
        signaturePngBytes: Uint8Array;
    }): Promise<AdmissionSignatureDto>;
    /**
     * Completes admission -> creates/links Phase 6 student -> creates Phase 4 PricingSnapshot ->
     * creates Enrollment (course/package) -> requests Phase 15 invoice.
     * Gated by required documents and required signatures; idempotent on retries.
     */
    approveAndEnroll(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        admissionApplicationId: string;
        selectedAddonIds?: readonly string[];
        discountAmount?: string | null;
    }): Promise<{
        application: AdmissionApplicationDto;
        enrollment: EnrollmentRecordDto;
    }>;
    /**
     * Standalone purchase flow for PAY_PER_LESSON / REFRESHER / ADD_ON_SERVICE.
     * Never forces an Enrollment record.
     */
    createStandalonePurchase(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        branchId: string;
        productId: string;
        productType: ProductType;
        fullName: string;
        phone: string;
        email?: string | null;
        existingLicenceStatus?: ExistingLicenceStatus;
        preferredPickupLocation?: string | null;
        preferredInstructorGender?: InstructorGenderPreference;
        selectedAddonIds?: readonly string[];
    }): Promise<StandalonePurchaseDto>;
}
//# sourceMappingURL=admission.service.d.ts.map