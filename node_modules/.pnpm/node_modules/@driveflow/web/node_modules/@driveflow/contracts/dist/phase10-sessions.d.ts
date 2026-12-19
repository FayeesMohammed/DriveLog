import { Provenance } from './enums.js';
import { SessionOutcomeCode } from './phase3-settings.js';
import { BookingType } from './phase9-scheduling.js';
export declare enum SessionExecutionStatus {
    READY = "READY",
    IN_PROGRESS = "IN_PROGRESS",
    PAUSED = "PAUSED",
    INTERRUPTED = "INTERRUPTED",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
    NO_SHOW = "NO_SHOW",
    REQUIRES_REVIEW = "REQUIRES_REVIEW"
}
export declare enum GroupAttendanceStatus {
    PRESENT = "PRESENT",
    ABSENT = "ABSENT",
    LATE = "LATE",
    EXCUSED = "EXCUSED"
}
export declare enum SosCategory {
    MEDICAL = "MEDICAL",
    ACCIDENT = "ACCIDENT",
    BREAKDOWN = "BREAKDOWN",
    PERSONAL_SAFETY = "PERSONAL_SAFETY",
    ROADSIDE_ASSISTANCE = "ROADSIDE_ASSISTANCE",
    OTHER = "OTHER"
}
export declare enum SosStatus {
    CREATED = "CREATED",
    DISPATCH_PENDING = "DISPATCH_PENDING",
    ACKNOWLEDGED = "ACKNOWLEDGED",
    IN_PROGRESS = "IN_PROGRESS",
    RESOLVED = "RESOLVED",
    CLOSED = "CLOSED",
    FAILED_TO_DISPATCH = "FAILED_TO_DISPATCH"
}
export interface GroupAttendanceEntryDto {
    readonly studentId: string;
    readonly status: GroupAttendanceStatus;
    readonly markedAtUtc: string;
    readonly markedBy: string;
}
export interface SessionExecutionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly bookingId: string;
    readonly sessionType: BookingType;
    readonly studentId: string;
    readonly instructorId: string | null;
    readonly vehicleId: string | null;
    readonly simulatorId: string | null;
    readonly theoryTopicRef: string | null;
    readonly status: SessionExecutionStatus;
    readonly finalOutcome: SessionOutcomeCode | null;
    readonly phase3OutcomeMatrixVersion: number | null;
    readonly pickupPinVerified: boolean;
    readonly dropoffPinVerified: boolean;
    readonly preUseChecklistPassed: boolean;
    readonly postUseChecklistPassed: boolean;
    readonly startingOdometerKm: number | null;
    readonly endingOdometerKm: number | null;
    readonly actualStartAtUtc: string | null;
    readonly actualEndAtUtc: string | null;
    readonly observations: string | null;
    readonly groupAttendance: readonly GroupAttendanceEntryDto[];
    readonly provenance: Provenance;
    readonly migrationBatchId: string | null;
}
export interface WorkRecordCorrectionDto {
    readonly correctedAtUtc: string;
    readonly correctedBy: string;
    readonly reason: string;
    readonly previousOutcome: SessionOutcomeCode;
    readonly newOutcome: SessionOutcomeCode;
}
export interface CompletedWorkRecordDto {
    readonly workRecordId: string;
    readonly executionId: string;
    readonly bookingId: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly instructorId: string;
    readonly sessionType: BookingType;
    readonly actualStartAtUtc: string;
    readonly actualEndAtUtc: string;
    readonly actualDurationMinutes: number;
    readonly finalOutcome: SessionOutcomeCode;
    readonly phase3OutcomeMatrixVersion: number;
    readonly measurableUnits: number;
    readonly finalizedAtUtc: string;
    readonly correctionHistory: readonly WorkRecordCorrectionDto[];
}
export interface SosIncidentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly executionId: string | null;
    readonly bookingId: string | null;
    readonly category: SosCategory;
    readonly status: SosStatus;
    readonly reportedBy: string;
    readonly notes: string;
    readonly idempotencyKey: string;
    readonly createdAtUtc: string;
}
//# sourceMappingURL=phase10-sessions.d.ts.map