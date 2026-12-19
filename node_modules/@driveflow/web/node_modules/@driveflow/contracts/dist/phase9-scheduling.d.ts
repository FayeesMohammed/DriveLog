import { Provenance } from './enums.js';
import { InstructorGenderPreference } from './phase5-enquiries.js';
import { TransmissionType } from './phase4-courses.js';
export declare enum BookingType {
    PRACTICAL_LESSON = "PRACTICAL_LESSON",
    TRIAL_LESSON = "TRIAL_LESSON",
    REFRESHER_LESSON = "REFRESHER_LESSON",
    SIMULATOR_SESSION = "SIMULATOR_SESSION",
    GROUP_THEORY_SESSION = "GROUP_THEORY_SESSION",
    DL_TEST_VEHICLE_RESERVATION = "DL_TEST_VEHICLE_RESERVATION"
}
export declare enum BookingStatus {
    DRAFT = "DRAFT",
    PENDING_CONFIRMATION = "PENDING_CONFIRMATION",
    CONFIRMED = "CONFIRMED",
    RESCHEDULED = "RESCHEDULED",
    CANCELLED = "CANCELLED",
    DISRUPTED = "DISRUPTED",
    COMPLETED = "COMPLETED",
    NO_SHOW = "NO_SHOW",
    EXPIRED = "EXPIRED"
}
export declare enum EntitlementLedgerEntryType {
    ALLOCATION = "ALLOCATION",
    RESERVATION = "RESERVATION",
    RELEASE = "RELEASE",
    CONSUMPTION = "CONSUMPTION",
    MANUAL_ADJUSTMENT = "MANUAL_ADJUSTMENT",
    REFUND_REVERSAL = "REFUND_REVERSAL",
    MIGRATION_ADJUSTMENT = "MIGRATION_ADJUSTMENT"
}
export interface PickupLocationSnapshotDto {
    readonly label: string;
    readonly address: string;
    readonly travelBufferMinutes: number;
}
export interface BookingDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly bookingType: BookingType;
    readonly status: BookingStatus;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly purchaseId: string | null;
    readonly trialRequestId: string | null;
    readonly officialTestId: string | null;
    readonly instructorId: string | null;
    readonly vehicleId: string | null;
    readonly simulatorId: string | null;
    readonly theoryTopicRef: string | null;
    readonly startAtUtc: string;
    readonly endAtUtc: string;
    readonly pickupSnapshot: PickupLocationSnapshotDto | null;
    readonly preferredInstructorGender: InstructorGenderPreference;
    readonly preferredTransmission: TransmissionType;
    readonly isMostPractisedVehicle: boolean;
    readonly seriesId: string | null;
    readonly provenance: Provenance;
    readonly migrationBatchId: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface EntitlementGrantDto {
    readonly id: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly enrollmentId: string | null;
    readonly purchaseId: string | null;
    readonly totalCredits: number;
    readonly reservedCredits: number;
    readonly consumedCredits: number;
    readonly remainingCredits: number;
    readonly validUntilUtc: string;
    readonly provenance: Provenance;
    readonly migrationBatchId: string | null;
}
export interface EntitlementLedgerEntryDto {
    readonly id: string;
    readonly schoolId: string;
    readonly grantId: string;
    readonly studentId: string;
    readonly bookingId: string | null;
    readonly entryType: EntitlementLedgerEntryType;
    readonly deltaCredits: number;
    readonly reason: string;
    readonly sourceRef: string | null;
    readonly provenance: Provenance;
    readonly migrationBatchId: string | null;
    readonly createdBy: string;
    readonly createdAt: string;
}
export interface BookingWaitlistEntryDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly bookingType: BookingType;
    readonly studentId: string;
    readonly slotStartAtUtc: string;
    readonly slotEndAtUtc: string;
    readonly priorityOrder: number;
    readonly status: 'WAITING' | 'OFFERED' | 'CLAIMED' | 'EXPIRED';
    readonly offerExpiresAtUtc: string | null;
}
export interface BookingDisruptionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly bookingId: string;
    readonly triggerType: 'INSTRUCTOR_UNAVAILABLE' | 'VEHICLE_BREAKDOWN';
    readonly sourceEventId: string;
    readonly status: 'OPEN' | 'REASSIGNED' | 'CANCELLED' | 'RESCHEDULED';
    readonly suggestedInstructorIds: readonly string[];
    readonly suggestedVehicleIds: readonly string[];
    readonly createdAt: string;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 10)
 * Used by Phase 9 DL_TEST_VEHICLE_RESERVATION to prioritize "same car they practised in".
 */
export interface IPractisedVehicleHistoryPort {
    getMostPractisedVehiclesForStudent(params: {
        schoolId: string;
        studentId: string;
    }): Promise<readonly {
        vehicleId: string;
        completedLessonCount: number;
    }[]>;
}
//# sourceMappingURL=phase9-scheduling.d.ts.map