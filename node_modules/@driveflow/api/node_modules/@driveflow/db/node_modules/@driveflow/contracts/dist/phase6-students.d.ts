import { ExistingLicenceStatus, GuardianLinkFlag, InstructorGenderPreference } from './index.js';
export declare enum StudentStatus {
    ACTIVE = "ACTIVE",
    ARCHIVED = "ARCHIVED",
    MERGED = "MERGED"
}
export declare enum DocumentVerificationStatus {
    PENDING = "PENDING",
    VERIFIED = "VERIFIED",
    REJECTED = "REJECTED"
}
export interface EmergencyContactDto {
    readonly name: string;
    readonly relationship: string;
    readonly phoneE164: string;
}
export interface StudentProfileDto {
    readonly id: string;
    readonly schoolId: string;
    readonly preferredBranchId: string;
    readonly registrationNumber: string;
    readonly fullName: string;
    readonly phoneE164: string | null;
    readonly email: string | null;
    readonly dateOfBirth: string | null;
    readonly homeAddress: string | null;
    readonly preferredPickupLocation: string | null;
    readonly preferredInstructorGender: InstructorGenderPreference;
    readonly preferredTimeWindow: string | null;
    readonly existingLicenceStatus: ExistingLicenceStatus;
    readonly existingLicenceNumber: string | null;
    readonly existingLicenceExpiryDate: string | null;
    readonly emergencyContacts: readonly EmergencyContactDto[];
    readonly notes: string | null;
    readonly sharedPhoneWarningStudentIds: readonly string[];
    readonly status: StudentStatus;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface GuardianProfileDto {
    readonly id: string;
    readonly schoolId: string;
    readonly fullName: string;
    readonly phoneE164: string;
    readonly email: string | null;
    readonly relationshipLabel: string;
    readonly createdAt: string;
}
export interface GuardianStudentLinkDto {
    readonly id: string;
    readonly schoolId: string;
    readonly guardianId: string;
    readonly guardianUserId: string | null;
    readonly studentId: string;
    readonly enabled: boolean;
    readonly flags: readonly GuardianLinkFlag[];
    readonly consentRecordedAt: string | null;
    readonly consentRecordedBy: string | null;
    readonly createdAt: string;
}
export interface StudentDocumentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly studentId: string;
    readonly documentType: string;
    readonly fileId: string;
    readonly verificationStatus: DocumentVerificationStatus;
    readonly verifiedBy: string | null;
    readonly verifiedAt: string | null;
    readonly rejectionReason: string | null;
    readonly createdAt: string;
}
//# sourceMappingURL=phase6-students.d.ts.map