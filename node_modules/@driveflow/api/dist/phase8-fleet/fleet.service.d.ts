import { BreakdownSeverity, FineResponsibilityStatus, IAuditLogService, IIdempotencyService, IOutboxService, ISessionExecutionLookupPort, RepeatBreakdownSummaryDto, SchoolOperationContext, SimulatorResourceDto, TransmissionType, VehicleDocStatus, VehicleDocumentDto, VehicleDto, VehicleFineDto, VehicleInspectionDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class FleetError extends Error {
    constructor(message: string);
}
export declare class FleetService {
    private readonly platformStore;
    private readonly authz;
    private readonly settings;
    private readonly sessionLookup;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly vehicles;
    private readonly simulators;
    private readonly documents;
    private readonly inspections;
    private readonly breakdowns;
    private readonly fines;
    private readonly expenses;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, settings: SchoolSettingsService, sessionLookup: ISessionExecutionLookupPort, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateBranch;
    createVehicle(ctx: SchoolOperationContext, input: {
        branchId: string;
        registrationNumber: string;
        make: string;
        model: string;
        year: number;
        fuelType: string;
        seatingCapacity: number;
        vehicleCategory: string;
        transmissionType: TransmissionType;
        hasDualControl: boolean;
        currentOdometerKm?: number;
    }): Promise<VehicleDto>;
    createSimulator(ctx: SchoolOperationContext, input: {
        branchId: string;
        stationCode: string;
        name: string;
        simulatorType: string;
    }): Promise<SimulatorResourceDto>;
    addVehicleDocument(ctx: SchoolOperationContext, params: {
        vehicleId: string;
        documentType: string;
        isMandatory: boolean;
        expiryDate: string;
        fileId: string;
    }): Promise<VehicleDocumentDto>;
    verifyVehicleDocument(ctx: SchoolOperationContext, vehicleId: string, documentId: string, status: VehicleDocStatus): Promise<VehicleDocumentDto>;
    /**
     * Evaluates Phase 3 vehicleDocEnforcementMode (DISABLED | WARN | BLOCK)
     * for Phase 9 reservations and Phase 10 lesson starts.
     */
    checkDocumentEligibility(schoolId: string, vehicleId: string, asOfDate?: Date): {
        allowed: boolean;
        warning: string | null;
    };
    /**
     * Reservations keep status RESERVED (never IN_USE).
     */
    reserveVehicle(schoolId: string, vehicleId: string): VehicleDto;
    /**
     * Only Phase 10 actual session-start transitions a vehicle to IN_USE.
     */
    handlePhase10SessionStart(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        vehicleId: string;
        startingOdometerKm: number;
    }): Promise<VehicleDto>;
    /**
     * Urgent breakdown workflow: marks UNAVAILABLE and immediately emits CRITICAL events
     * to Phase 9 (reassignment) and Phase 17 (urgent alert).
     */
    reportBreakdown(ctx: SchoolOperationContext, params: {
        vehicleId: string;
        severity: BreakdownSeverity;
        faultNotes: string;
    }): Promise<VehicleDto>;
    recordInspection(ctx: SchoolOperationContext, params: {
        vehicleId: string;
        inspectionType: VehicleInspectionDto['inspectionType'];
        passed: boolean;
        failedMandatoryItems?: readonly string[];
    }): Promise<VehicleInspectionDto>;
    clearVehicleForService(ctx: SchoolOperationContext, vehicleId: string): Promise<VehicleDto>;
    /**
     * Records a traffic fine/challan and automatically traces the driver via Phase 10 execution window.
     * Never auto-deducts from instructor payroll.
     */
    recordFine(ctx: SchoolOperationContext, params: {
        vehicleId: string;
        challanReferenceNumber: string;
        violationType: string;
        violationTimestamp: string;
        location: string;
        amount: string;
        currency: string;
        dueDate: string;
        evidenceFileRef?: string | null;
    }): Promise<VehicleFineDto>;
    getFineById(schoolId: string, fineId: string): VehicleFineDto | null;
    updateFineResponsibility(ctx: SchoolOperationContext, fineId: string, responsibilityStatus: FineResponsibilityStatus): Promise<VehicleFineDto>;
    getRepeatBreakdownRanking(schoolId: string): RepeatBreakdownSummaryDto[];
}
//# sourceMappingURL=fleet.service.d.ts.map