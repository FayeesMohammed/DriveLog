import { TransmissionType } from './phase4-courses.js';
export declare enum EmploymentType {
    FULL_TIME = "FULL_TIME",
    PART_TIME = "PART_TIME",
    CONTRACT = "CONTRACT",
    TEMPORARY = "TEMPORARY"
}
export declare enum InstructorOperationalStatus {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
    SUSPENDED = "SUSPENDED",
    ON_LEAVE = "ON_LEAVE"
}
export declare enum InstructorGender {
    WOMAN = "WOMAN",
    MAN = "MAN",
    NON_BINARY = "NON_BINARY",
    PREFER_NOT_TO_SAY = "PREFER_NOT_TO_SAY"
}
export declare enum QualificationVerificationStatus {
    PENDING = "PENDING",
    VERIFIED = "VERIFIED",
    REJECTED = "REJECTED",
    EXPIRED = "EXPIRED"
}
export declare enum LeaveRequestStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    CANCELLED = "CANCELLED"
}
export declare enum PayoutRateType {
    FIXED_MONTHLY = "FIXED_MONTHLY",
    HOURLY = "HOURLY",
    PER_PRACTICAL_LESSON = "PER_PRACTICAL_LESSON",
    PER_SIMULATOR_SESSION = "PER_SIMULATOR_SESSION",
    PER_GROUP_THEORY_SESSION = "PER_GROUP_THEORY_SESSION",
    PERCENTAGE = "PERCENTAGE",
    CUSTOM = "CUSTOM"
}
export interface InstructorProfileDto {
    readonly id: string;
    readonly schoolId: string;
    readonly userId: string;
    readonly employeeId: string;
    readonly fullName: string;
    readonly branchIds: readonly string[];
    readonly joiningDate: string;
    readonly employmentType: EmploymentType;
    readonly operationalStatus: InstructorOperationalStatus;
    readonly gender: InstructorGender | null;
    readonly vehicleCategoriesTaught: readonly string[];
    readonly licenceCategoriesTaught: readonly string[];
    readonly transmissionsTaught: readonly TransmissionType[];
    readonly languagesSpoken: readonly string[];
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface InstructorQualificationDto {
    readonly id: string;
    readonly schoolId: string;
    readonly instructorId: string;
    readonly name: string;
    readonly certificateNumber: string;
    readonly issuingAuthority: string;
    readonly licenceCategoryCode: string | null;
    readonly issueDate: string;
    readonly expiryDate: string;
    readonly isMandatory: boolean;
    readonly verificationStatus: QualificationVerificationStatus;
    readonly fileRef: string | null;
    readonly verifiedBy: string | null;
}
export interface StudentInstructorAssignmentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly instructorId: string;
    readonly startDate: string;
    readonly endDate: string | null;
    readonly isActive: boolean;
    readonly reason: string | null;
    readonly createdBy: string;
}
export interface InstructorHandoverDto {
    readonly id: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly previousInstructorId: string;
    readonly newInstructorId: string;
    readonly effectiveAt: string;
    readonly reason: string;
    readonly notes: string | null;
    readonly enrollmentId: string | null;
    readonly approvedBy: string;
    readonly createdAt: string;
}
export interface InstructorShiftDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly instructorId: string;
    readonly dayOfWeek: number;
    readonly startTime: string;
    readonly endTime: string;
    readonly breakMinutes: number;
    readonly effectiveFrom: string;
    readonly effectiveTo: string | null;
}
export interface InstructorLeaveRequestDto {
    readonly id: string;
    readonly schoolId: string;
    readonly instructorId: string;
    readonly date: string;
    readonly startTime: string | null;
    readonly endTime: string | null;
    readonly isUrgentSickCall: boolean;
    readonly reason: string;
    readonly status: LeaveRequestStatus;
    readonly approvedBy: string | null;
    readonly createdAt: string;
}
/**
 * Authoritative availability contract consumed by Phase 9.
 * Phase 9 must NOT create a duplicate InstructorAvailability table.
 */
export interface InstructorAvailabilityDto {
    readonly instructorId: string;
    readonly userId: string;
    readonly schoolId: string;
    readonly operationalStatus: InstructorOperationalStatus;
    readonly eligibleBranchIds: readonly string[];
    readonly gender: InstructorGender | null;
    readonly vehicleCategoriesTaught: readonly string[];
    readonly transmissionsTaught: readonly TransmissionType[];
    readonly languagesSpoken: readonly string[];
    readonly qualificationEligible: boolean;
    readonly activeShifts: readonly InstructorShiftDto[];
    readonly approvedLeaves: readonly InstructorLeaveRequestDto[];
}
export interface InstructorPayoutRateRuleDto {
    readonly rateType: PayoutRateType;
    readonly amount: string;
    readonly currency: string;
    readonly overtimeMultiplier: string | null;
    readonly weekendMultiplier: string | null;
}
export interface InstructorPayoutAgreementVersionDto {
    readonly id: string;
    readonly agreementId: string;
    readonly schoolId: string;
    readonly instructorId: string;
    readonly versionNumber: number;
    readonly effectiveFrom: string;
    readonly effectiveTo: string | null;
    readonly rateRules: readonly InstructorPayoutRateRuleDto[];
    readonly isReferencedByPayroll: boolean;
    readonly createdBy: string;
    readonly approvedBy: string | null;
    readonly createdAt: string;
}
//# sourceMappingURL=phase7-instructors.d.ts.map