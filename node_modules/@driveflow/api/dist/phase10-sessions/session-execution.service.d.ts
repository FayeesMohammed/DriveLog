import { CompletedWorkRecordDto, GroupAttendanceStatus, IAuditLogService, IIdempotencyService, IOutboxService, IPractisedVehicleHistoryPort, ISessionExecutionLookupPort, SchoolOperationContext, SessionExecutionDto, SessionOutcomeCode, SosCategory, SosIncidentDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { SessionOutcomeMatrixService } from '../phase3-settings/outcome-matrix.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { EntitlementLedgerService } from '../phase9-scheduling/entitlement-ledger.service.js';
import { SchedulingService } from '../phase9-scheduling/scheduling.service.js';
export declare class SessionExecutionError extends Error {
    constructor(message: string);
}
export declare class SessionExecutionService implements ISessionExecutionLookupPort, IPractisedVehicleHistoryPort {
    private readonly authz;
    private readonly settings;
    private readonly outcomeMatrix;
    private readonly fleet;
    private readonly scheduling;
    private readonly ledger;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly executions;
    private readonly workRecords;
    private readonly sosIncidents;
    constructor(authz: AuthorizationService, settings: SchoolSettingsService, outcomeMatrix: SessionOutcomeMatrixService, fleet: FleetService, scheduling: SchedulingService, ledger: EntitlementLedgerService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    startSession(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        bookingId: string;
        pickupPinVerified?: boolean;
        preUseChecklistPassed?: boolean;
        startingOdometerKm?: number | null;
        startedAtUtc?: string;
    }): Promise<SessionExecutionDto>;
    markGroupAttendance(ctx: SchoolOperationContext, executionId: string, entries: Array<{
        studentId: string;
        status: GroupAttendanceStatus;
    }>): Promise<SessionExecutionDto>;
    finalizeSession(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        executionId: string;
        outcome: SessionOutcomeCode;
        dropoffPinVerified?: boolean;
        postUseChecklistPassed?: boolean;
        endingOdometerKm?: number | null;
        observations?: string | null;
        endedAtUtc?: string;
    }): Promise<{
        execution: SessionExecutionDto;
        workRecord: CompletedWorkRecordDto | null;
    }>;
    /**
     * Authorized amendment to an immutable CompletedWorkRecord (appends correctionHistory).
     */
    amendWorkRecord(ctx: SchoolOperationContext, executionId: string, newOutcome: SessionOutcomeCode, reason: string): Promise<CompletedWorkRecordDto>;
    /**
     * In-session SOS emergency trigger (idempotent for offline-queued retries).
     * If category === BREAKDOWN, triggers Phase 8 breakdown workflow with CAN_REPORT_VEHICLE_BREAKDOWNS.
     */
    triggerSos(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        branchId: string;
        executionId?: string | null;
        bookingId?: string | null;
        vehicleId?: string | null;
        category: SosCategory;
        notes: string;
    }): Promise<SosIncidentDto>;
    /**
     * Authoritative driver-at-the-time lookup for Phase 8 VehicleFine.
     */
    findExecutionByVehicleAndTime(params: {
        schoolId: string;
        vehicleId: string;
        timestampIso: string;
    }): Promise<{
        executionId: string;
        instructorId: string;
        studentId: string;
    } | null>;
    /**
     * Authoritative practised-vehicle history for Phase 9 DL_TEST_VEHICLE_RESERVATION.
     */
    getMostPractisedVehiclesForStudent(params: {
        schoolId: string;
        studentId: string;
    }): Promise<readonly {
        vehicleId: string;
        completedLessonCount: number;
    }[]>;
    listWorkRecords(schoolId: string): CompletedWorkRecordDto[];
    listExecutions(schoolId: string): SessionExecutionDto[];
}
//# sourceMappingURL=session-execution.service.d.ts.map