import { TransmissionType } from './phase4-courses.js';
export declare enum VehicleOperationalStatus {
    AVAILABLE = "AVAILABLE",
    RESERVED = "RESERVED",
    IN_USE = "IN_USE",
    MAINTENANCE = "MAINTENANCE",
    UNAVAILABLE = "UNAVAILABLE",
    RETIRED = "RETIRED"
}
export declare enum VehicleDocStatus {
    VALID = "VALID",
    EXPIRING_SOON = "EXPIRING_SOON",
    EXPIRED = "EXPIRED",
    PENDING_VERIFICATION = "PENDING_VERIFICATION",
    REJECTED = "REJECTED"
}
export declare enum BreakdownSeverity {
    LOW = "LOW",
    MEDIUM = "MEDIUM",
    HIGH = "HIGH",
    CRITICAL = "CRITICAL"
}
export declare enum FineStatus {
    UNPAID = "UNPAID",
    DISPUTED = "DISPUTED",
    PAID = "PAID",
    WAIVED = "WAIVED"
}
export declare enum FineAttributionSource {
    PHASE_10_EXECUTION = "PHASE_10_EXECUTION",
    PHASE_9_BOOKING = "PHASE_9_BOOKING",
    MANUAL_ENTRY = "MANUAL_ENTRY",
    UNIDENTIFIED = "UNIDENTIFIED"
}
export declare enum FineResponsibilityStatus {
    PENDING_REVIEW = "PENDING_REVIEW",
    SCHOOL = "SCHOOL",
    INSTRUCTOR = "INSTRUCTOR",
    STUDENT = "STUDENT",
    UNKNOWN = "UNKNOWN"
}
export interface VehicleDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly registrationNumber: string;
    readonly make: string;
    readonly model: string;
    readonly year: number;
    readonly fuelType: string;
    readonly seatingCapacity: number;
    readonly vehicleCategory: string;
    readonly transmissionType: TransmissionType;
    readonly hasDualControl: boolean;
    readonly currentOdometerKm: number;
    readonly operationalStatus: VehicleOperationalStatus;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface SimulatorResourceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly stationCode: string;
    readonly name: string;
    readonly simulatorType: string;
    readonly operationalStatus: VehicleOperationalStatus;
    readonly createdAt: string;
}
export interface VehicleDocumentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly vehicleId: string;
    readonly documentType: string;
    readonly isMandatory: boolean;
    readonly expiryDate: string;
    readonly fileId: string;
    readonly status: VehicleDocStatus;
    readonly verifiedBy: string | null;
}
export interface VehicleInspectionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly vehicleId: string;
    readonly inspectionType: 'PRE_USE' | 'POST_USE' | 'SCHEDULED' | 'MAINTENANCE' | 'INCIDENT';
    readonly passed: boolean;
    readonly failedMandatoryItems: readonly string[];
    readonly inspectedBy: string;
    readonly inspectedAt: string;
}
export interface VehicleFineDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly vehicleId: string;
    readonly challanReferenceNumber: string;
    readonly violationType: string;
    readonly violationTimestamp: string;
    readonly location: string;
    readonly amount: string;
    readonly currency: string;
    readonly dueDate: string;
    readonly status: FineStatus;
    readonly evidenceFileRef: string | null;
    readonly phase15ExpenseReference: string | null;
    readonly attributionSource: FineAttributionSource;
    readonly attributedInstructorId: string | null;
    readonly attributedStudentId: string | null;
    readonly phase10ExecutionId: string | null;
    readonly responsibilityStatus: FineResponsibilityStatus;
}
export interface VehicleExpenseReferenceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly vehicleId: string;
    readonly category: 'FUEL' | 'CHARGING' | 'MAINTENANCE' | 'REPAIR' | 'INSURANCE' | 'PERMIT' | 'CLEANING' | 'VEHICLE_FINE';
    readonly actualAmount: string;
    readonly currency: string;
    readonly phase15ExpenseId: string | null;
    readonly recordedAt: string;
}
export interface RepeatBreakdownSummaryDto {
    readonly vehicleId: string;
    readonly registrationNumber: string;
    readonly breakdownCount: number;
    readonly totalRunningCost: string;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 10)
 * Used by Phase 8 VehicleFine automatic driver attribution.
 */
export interface ISessionExecutionLookupPort {
    findExecutionByVehicleAndTime(params: {
        schoolId: string;
        vehicleId: string;
        timestampIso: string;
    }): Promise<{
        executionId: string;
        instructorId: string;
        studentId: string;
    } | null>;
}
//# sourceMappingURL=phase8-fleet.d.ts.map