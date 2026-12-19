import { CommunicationChannel, SchoolOperationContext } from './index.js';
import { PricingSnapshotDto, ProductType, TransmissionType } from './phase4-courses.js';
export declare enum ExistingLicenceStatus {
    NONE = "NONE",
    HAS_LL = "HAS_LL",
    HAS_DL = "HAS_DL"
}
export declare enum InstructorGenderPreference {
    ANY = "ANY",
    WOMAN = "WOMAN",
    MAN = "MAN"
}
export declare enum EnquiryStatus {
    NEW = "NEW",
    CONTACTED = "CONTACTED",
    FOLLOW_UP_REQUIRED = "FOLLOW_UP_REQUIRED",
    TRIAL_OFFERED = "TRIAL_OFFERED",
    TRIAL_BOOKED = "TRIAL_BOOKED",
    TRIAL_COMPLETED = "TRIAL_COMPLETED",
    INTERESTED = "INTERESTED",
    ADMISSION_IN_PROGRESS = "ADMISSION_IN_PROGRESS",
    CONVERTED = "CONVERTED",
    NOT_INTERESTED = "NOT_INTERESTED",
    LOST = "LOST"
}
export declare enum FollowUpChannel {
    CALL = "CALL",
    WHATSAPP = "WHATSAPP",
    EMAIL = "EMAIL",
    IN_PERSON = "IN_PERSON"
}
export declare enum FollowUpStatus {
    PENDING = "PENDING",
    COMPLETED = "COMPLETED",
    MISSED = "MISSED",
    CANCELLED = "CANCELLED"
}
export declare enum TrialOutcome {
    INTERESTED = "INTERESTED",
    NOT_INTERESTED = "NOT_INTERESTED",
    FOLLOW_UP_REQUIRED = "FOLLOW_UP_REQUIRED",
    READY_FOR_ADMISSION = "READY_FOR_ADMISSION",
    TRIAL_CANCELLED = "TRIAL_CANCELLED",
    TRIAL_NOT_ATTENDED = "TRIAL_NOT_ATTENDED"
}
export declare enum AdmissionStatus {
    DRAFT = "DRAFT",
    PENDING_DOCUMENTS_OR_SIGNATURE = "PENDING_DOCUMENTS_OR_SIGNATURE",
    APPROVED = "APPROVED",
    ENROLLED = "ENROLLED",
    DECLINED = "DECLINED"
}
export declare enum SignatureSignerRole {
    STUDENT = "STUDENT",
    GUARDIAN = "GUARDIAN",
    AUTHORIZED_REPRESENTATIVE = "AUTHORIZED_REPRESENTATIVE"
}
export declare enum SignatureAcceptanceStatus {
    PENDING = "PENDING",
    SIGNED = "SIGNED",
    DECLINED = "DECLINED",
    SUPERSEDED = "SUPERSEDED"
}
export interface EnquiryStatusHistoryDto {
    readonly id: string;
    readonly fromStatus: EnquiryStatus | null;
    readonly toStatus: EnquiryStatus;
    readonly changedBy: string;
    readonly changedAt: string;
    readonly note: string | null;
}
export interface EnquiryDto {
    readonly id: string;
    readonly schoolId: string;
    readonly preferredBranchId: string;
    readonly source: string;
    readonly fullName: string;
    readonly phoneE164: string;
    readonly email: string | null;
    readonly dateOfBirth: string | null;
    readonly interestedProductId: string | null;
    readonly licenceCategoryCode: string | null;
    readonly preferredTransmission: TransmissionType;
    readonly existingLicenceStatus: ExistingLicenceStatus;
    readonly existingLicenceNumber: string | null;
    readonly existingLicenceExpiryDate: string | null;
    readonly preferredPickupLocation: string | null;
    readonly homeAddress: string | null;
    readonly preferredInstructorGender: InstructorGenderPreference;
    readonly preferredTimeWindow: string | null;
    readonly preferredCommunicationChannel: CommunicationChannel;
    readonly assignedStaffId: string | null;
    readonly notes: string | null;
    readonly status: EnquiryStatus;
    readonly duplicateWarningEnquiryIds: readonly string[];
    readonly statusHistory: readonly EnquiryStatusHistoryDto[];
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface FollowUpDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly enquiryId: string;
    readonly scheduledAtUtc: string;
    readonly channel: FollowUpChannel;
    readonly assignedStaffId: string;
    readonly notes: string | null;
    readonly status: FollowUpStatus;
    readonly createdAt: string;
}
export interface TrialFeeSnapshotDto {
    readonly feeAmount: string;
    readonly currency: string;
    readonly isFreeTrialOverride: boolean;
    readonly overrideReason: string | null;
}
export interface TrialRequestDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly enquiryId: string;
    readonly bookingId: string | null;
    readonly trialFeeSnapshot: TrialFeeSnapshotDto;
    readonly outcome: TrialOutcome | null;
    readonly executionConfirmedByPhase10: boolean;
    readonly createdAt: string;
}
export interface AdmissionSignatureDto {
    readonly signatureId: string;
    readonly admissionApplicationId: string;
    readonly termsVersion: string;
    readonly signerName: string;
    readonly signerRole: SignatureSignerRole;
    readonly signedAt: string;
    readonly signatureMethod: 'TOUCH_PAD' | 'LINK_SIGN';
    readonly fileRef: string;
    readonly acceptanceStatus: SignatureAcceptanceStatus;
}
export interface AdmissionApplicationDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly sourceEnquiryId: string | null;
    readonly targetProductId: string;
    readonly targetProductType: ProductType;
    readonly fullName: string;
    readonly phoneE164: string;
    readonly email: string | null;
    readonly dateOfBirth: string | null;
    readonly homeAddress: string | null;
    readonly preferredPickupLocation: string | null;
    readonly preferredInstructorGender: InstructorGenderPreference;
    readonly preferredTimeWindow: string | null;
    readonly existingLicenceStatus: ExistingLicenceStatus;
    readonly existingLicenceNumber: string | null;
    readonly existingLicenceExpiryDate: string | null;
    readonly requiredDocumentTypes: readonly string[];
    readonly verifiedDocumentRefs: Readonly<Record<string, string>>;
    readonly requiresGuardianSignature: boolean;
    readonly signatures: readonly AdmissionSignatureDto[];
    readonly status: AdmissionStatus;
    readonly studentId: string | null;
    readonly pricingSnapshotId: string | null;
    readonly enrollmentId: string | null;
    readonly purchaseId: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface EnrollmentRecordDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly admissionApplicationId: string;
    readonly productId: string;
    readonly pricingSnapshotId: string;
    readonly invoiceId: string | null;
    readonly createdAt: string;
}
export interface StandalonePurchaseDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly productId: string;
    readonly productType: ProductType;
    readonly pricingSnapshotId: string;
    readonly invoiceId: string | null;
    readonly createdAt: string;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 6)
 */
export interface IStudentProfilePort {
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
}
/**
 * PENDING_INTEGRATION (Owned by Phase 9)
 */
export interface ITrialBookingPort {
    requestTrialBooking(ctx: SchoolOperationContext, input: {
        schoolId: string;
        branchId: string;
        enquiryId: string;
        fullName: string;
        phoneE164: string;
        preferredTransmission: TransmissionType;
        preferredInstructorGender: InstructorGenderPreference;
        preferredPickupLocation: string | null;
        preferredTimeWindow: string | null;
        trialFeeSnapshot: TrialFeeSnapshotDto;
    }): Promise<{
        bookingId: string;
    }>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 15)
 */
export interface IInvoiceRequestPort {
    requestInvoiceForSnapshot(ctx: SchoolOperationContext, input: {
        schoolId: string;
        branchId: string;
        studentId: string;
        referenceType: 'ENROLLMENT' | 'PURCHASE';
        referenceId: string;
        snapshot: PricingSnapshotDto;
    }): Promise<{
        invoiceId: string;
    }>;
}
//# sourceMappingURL=phase5-enquiries.d.ts.map