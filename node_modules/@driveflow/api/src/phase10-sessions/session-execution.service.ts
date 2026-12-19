import crypto from 'node:crypto';
import {
  AuditAction,
  BookingType,
  BreakdownSeverity,
  CompletedWorkRecordDto,
  GroupAttendanceStatus,
  IAuditLogService,
  IIdempotencyService,
  IOutboxService,
  IPractisedVehicleHistoryPort,
  ISessionExecutionLookupPort,
  PinVerificationMode,
  PinVerificationStage,
  PriorityClass,
  Provenance,
  SchoolOperationContext,
  SessionExecutionDto,
  SessionExecutionStatus,
  SessionOutcomeCode,
  SosCategory,
  SosIncidentDto,
  SosStatus,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { SessionOutcomeMatrixService } from '../phase3-settings/outcome-matrix.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { EntitlementLedgerService } from '../phase9-scheduling/entitlement-ledger.service.js';
import { SchedulingService } from '../phase9-scheduling/scheduling.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class SessionExecutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionExecutionError';
  }
}

export class SessionExecutionService
  implements ISessionExecutionLookupPort, IPractisedVehicleHistoryPort
{
  private readonly executions = new Map<string, SessionExecutionDto>();
  private readonly workRecords = new Map<string, CompletedWorkRecordDto>(); // executionId -> record
  private readonly sosIncidents = new Map<string, SosIncidentDto>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly settings: SchoolSettingsService,
    private readonly outcomeMatrix: SessionOutcomeMatrixService,
    private readonly fleet: FleetService,
    private readonly scheduling: SchedulingService,
    private readonly ledger: EntitlementLedgerService,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  async startSession(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      bookingId: string;
      pickupPinVerified?: boolean;
      preUseChecklistPassed?: boolean;
      startingOdometerKm?: number | null;
      startedAtUtc?: string;
    },
  ): Promise<SessionExecutionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_START_LESSONS');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase10.startSession',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const booking = this.scheduling.getBooking(ctx.schoolId, params.bookingId);
        if (!booking) {
          throw new TenantAuthorizationError('Booking not found in school');
        }

        const pinMode = this.settings.resolveSetting<PinVerificationMode>(
          ctx.schoolId,
          'pinVerificationMode',
          booking.branchId,
        ).value;
        if (pinMode === PinVerificationMode.REQUIRED && !params.pickupPinVerified) {
          throw new SessionExecutionError(
            'Pickup PIN verification is REQUIRED before starting session',
          );
        }

        const isRoadLesson =
          booking.bookingType === BookingType.PRACTICAL_LESSON ||
          booking.bookingType === BookingType.TRIAL_LESSON ||
          booking.bookingType === BookingType.REFRESHER_LESSON;

        if (isRoadLesson && booking.vehicleId) {
          if (!params.preUseChecklistPassed) {
            throw new SessionExecutionError(
              'Passed Phase 8 pre-use checklist is required before starting road lesson',
            );
          }
          const docCheck = this.fleet.checkDocumentEligibility(
            ctx.schoolId,
            booking.vehicleId,
          );
          if (!docCheck.allowed) {
            throw new SessionExecutionError(
              docCheck.warning ?? 'Vehicle documents blocked session start',
            );
          }
          await this.fleet.handlePhase10SessionStart(ctx, {
            idempotencyKey: `p10-veh-start-${booking.id}`,
            vehicleId: booking.vehicleId,
            startingOdometerKm: params.startingOdometerKm ?? 0,
          });
        }

        const startAt = params.startedAtUtc ?? new Date().toISOString();
        const exec: SessionExecutionDto = {
          id: `exec_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: booking.branchId,
          bookingId: booking.id,
          sessionType: booking.bookingType,
          studentId: booking.studentId,
          instructorId: booking.instructorId,
          vehicleId: booking.vehicleId,
          simulatorId: booking.simulatorId,
          theoryTopicRef: booking.theoryTopicRef,
          status: SessionExecutionStatus.IN_PROGRESS,
          finalOutcome: null,
          phase3OutcomeMatrixVersion: null,
          pickupPinVerified: Boolean(params.pickupPinVerified),
          dropoffPinVerified: false,
          preUseChecklistPassed: Boolean(params.preUseChecklistPassed),
          postUseChecklistPassed: false,
          startingOdometerKm: params.startingOdometerKm ?? null,
          endingOdometerKm: null,
          actualStartAtUtc: startAt,
          actualEndAtUtc: null,
          observations: null,
          groupAttendance: [],
          provenance: Provenance.NATIVE,
          migrationBatchId: null,
        };
        this.executions.set(exec.id, exec);

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'SESSION_STARTED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: booking.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `ses-start-${exec.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'session-execution-service',
          payload: {
            schoolId: ctx.schoolId,
            executionId: exec.id,
            bookingId: booking.id,
          },
        });

        return exec;
      },
    });

    return res.response;
  }

  async markGroupAttendance(
    ctx: SchoolOperationContext,
    executionId: string,
    entries: Array<{ studentId: string; status: GroupAttendanceStatus }>,
  ): Promise<SessionExecutionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_RECORD_ATTENDANCE');
    const exec = this.executions.get(executionId);
    if (!exec || exec.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Execution not found in school');
    }

    const now = new Date().toISOString();
    const byStudent = new Map(exec.groupAttendance.map((a) => [a.studentId, a]));
    for (const e of entries) {
      byStudent.set(e.studentId, {
        studentId: e.studentId,
        status: e.status,
        markedAtUtc: now,
        markedBy: ctx.actor.userId,
      });
    }

    const updated: SessionExecutionDto = {
      ...exec,
      groupAttendance: [...byStudent.values()],
    };
    this.executions.set(exec.id, updated);
    return updated;
  }

  async finalizeSession(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      executionId: string;
      outcome: SessionOutcomeCode;
      dropoffPinVerified?: boolean;
      postUseChecklistPassed?: boolean;
      endingOdometerKm?: number | null;
      observations?: string | null;
      endedAtUtc?: string;
    },
  ): Promise<{ execution: SessionExecutionDto; workRecord: CompletedWorkRecordDto | null }> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_COMPLETE_LESSONS');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase10.finalizeSession',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const exec = this.executions.get(params.executionId);
        if (!exec || exec.schoolId !== ctx.schoolId) {
          throw new TenantAuthorizationError('Execution not found in school');
        }

        const pinMode = this.settings.resolveSetting<PinVerificationMode>(
          ctx.schoolId,
          'pinVerificationMode',
          exec.branchId,
        ).value;
        const pinStage = this.settings.resolveSetting<PinVerificationStage>(
          ctx.schoolId,
          'pinVerificationStage',
          exec.branchId,
        ).value;

        if (
          pinMode === PinVerificationMode.REQUIRED &&
          pinStage === PinVerificationStage.PICKUP_AND_DROPOFF &&
          !params.dropoffPinVerified
        ) {
          throw new SessionExecutionError(
            'Drop-off PIN verification is REQUIRED before finalizing session',
          );
        }

        if (
          params.endingOdometerKm !== undefined &&
          params.endingOdometerKm !== null &&
          exec.startingOdometerKm !== null &&
          params.endingOdometerKm < exec.startingOdometerKm
        ) {
          throw new SessionExecutionError('endingOdometerKm cannot be less than startingOdometerKm');
        }

        if (exec.vehicleId && params.endingOdometerKm !== undefined && params.endingOdometerKm !== null) {
          await this.outbox.enqueueInTransaction(null, {
            eventType: 'SESSION_ODOMETER_RECORDED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: exec.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `odo-${exec.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'session-execution-service',
            payload: {
              schoolId: ctx.schoolId,
              vehicleId: exec.vehicleId,
              odometerKm: params.endingOdometerKm,
            },
          });
        }

        const matrix = this.outcomeMatrix.getActiveVersion(ctx.schoolId);
        this.outcomeMatrix.markReferenced(ctx.schoolId, matrix.version);

        const endAt = params.endedAtUtc ?? new Date().toISOString();
        const finalized: SessionExecutionDto = {
          ...exec,
          status:
            params.outcome === SessionOutcomeCode.INTERRUPTED
              ? SessionExecutionStatus.INTERRUPTED
              : params.outcome === SessionOutcomeCode.NO_SHOW
                ? SessionExecutionStatus.NO_SHOW
                : SessionExecutionStatus.COMPLETED,
          finalOutcome: params.outcome,
          phase3OutcomeMatrixVersion: matrix.version,
          dropoffPinVerified: Boolean(params.dropoffPinVerified),
          postUseChecklistPassed: Boolean(params.postUseChecklistPassed),
          endingOdometerKm: params.endingOdometerKm ?? exec.endingOdometerKm,
          actualEndAtUtc: endAt,
          observations: params.observations ?? exec.observations,
        };
        this.executions.set(exec.id, finalized);

        // Apply authoritative outcome to Phase 9 Entitlement Ledger
        await this.ledger.applyPhase10Outcome(ctx, exec.bookingId, params.outcome);

        // Create idempotent CompletedWorkRecord for Phase 16 (zero payroll calculations here)
        let workRecord: CompletedWorkRecordDto | null =
          this.workRecords.get(exec.id) ?? null;
        if (!workRecord && exec.instructorId && exec.actualStartAtUtc) {
          const durationMins = Math.max(
            1,
            Math.round(
              (new Date(endAt).getTime() - new Date(exec.actualStartAtUtc).getTime()) /
                60_000,
            ),
          );
          workRecord = {
            workRecordId: `cwr_${crypto.randomUUID()}`,
            executionId: exec.id,
            bookingId: exec.bookingId,
            schoolId: ctx.schoolId,
            branchId: exec.branchId,
            instructorId: exec.instructorId,
            sessionType: exec.sessionType,
            actualStartAtUtc: exec.actualStartAtUtc,
            actualEndAtUtc: endAt,
            actualDurationMinutes: durationMins,
            finalOutcome: params.outcome,
            phase3OutcomeMatrixVersion: matrix.version,
            measurableUnits: 1,
            finalizedAtUtc: endAt,
            correctionHistory: [],
          };
          this.workRecords.set(exec.id, workRecord);

          await this.outbox.enqueueInTransaction(null, {
            eventType: 'COMPLETED_WORK_RECORD_CREATED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: exec.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `cwr-${exec.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'session-execution-service',
            payload: {
              schoolId: ctx.schoolId,
              workRecordId: workRecord.workRecordId,
              executionId: exec.id,
            },
          });
        }

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'SESSION_OUTCOME_FINALIZED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: exec.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `ses-out-${exec.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'session-execution-service',
          payload: {
            schoolId: ctx.schoolId,
            executionId: exec.id,
            outcome: params.outcome,
          },
        });

        return { execution: finalized, workRecord };
      },
    });

    return res.response;
  }

  /**
   * Authorized amendment to an immutable CompletedWorkRecord (appends correctionHistory).
   */
  async amendWorkRecord(
    ctx: SchoolOperationContext,
    executionId: string,
    newOutcome: SessionOutcomeCode,
    reason: string,
  ): Promise<CompletedWorkRecordDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_AMEND_SESSION_RECORDS');
    const rec = this.workRecords.get(executionId);
    if (!rec || rec.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Work record not found in school');
    }
    const amended: CompletedWorkRecordDto = {
      ...rec,
      finalOutcome: newOutcome,
      correctionHistory: [
        ...rec.correctionHistory,
        {
          correctedAtUtc: new Date().toISOString(),
          correctedBy: ctx.actor.userId,
          reason,
          previousOutcome: rec.finalOutcome,
          newOutcome,
        },
      ],
    };
    this.workRecords.set(executionId, amended);
    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'CompletedWorkRecord',
      entityId: rec.workRecordId,
      afterMetadata: { newOutcome },
      reason,
    });
    return amended;
  }

  /**
   * In-session SOS emergency trigger (idempotent for offline-queued retries).
   * If category === BREAKDOWN, triggers Phase 8 breakdown workflow with CAN_REPORT_VEHICLE_BREAKDOWNS.
   */
  async triggerSos(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      branchId: string;
      executionId?: string | null;
      bookingId?: string | null;
      vehicleId?: string | null;
      category: SosCategory;
      notes: string;
    },
  ): Promise<SosIncidentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_TRIGGER_SOS');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase10.triggerSos',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const incident: SosIncidentDto = {
          id: `sos_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          executionId: params.executionId ?? null,
          bookingId: params.bookingId ?? null,
          category: params.category,
          status: SosStatus.CREATED,
          reportedBy: ctx.actor.userId,
          notes: params.notes,
          idempotencyKey: params.idempotencyKey,
          createdAtUtc: new Date().toISOString(),
        };
        this.sosIncidents.set(incident.id, incident);

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'SOS_INCIDENT_CREATED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `sos-evt-${incident.id}`,
          priority: PriorityClass.CRITICAL,
          producer: 'session-execution-service',
          payload: {
            schoolId: ctx.schoolId,
            incidentId: incident.id,
            category: params.category,
          },
        });

        if (params.category === SosCategory.BREAKDOWN && params.vehicleId) {
          await this.fleet.reportBreakdown(ctx, {
            vehicleId: params.vehicleId,
            severity: BreakdownSeverity.HIGH,
            faultNotes: params.notes,
          });
        }

        return incident;
      },
    });

    return res.response;
  }

  /**
   * Authoritative driver-at-the-time lookup for Phase 8 VehicleFine.
   */
  async findExecutionByVehicleAndTime(params: {
    schoolId: string;
    vehicleId: string;
    timestampIso: string;
  }): Promise<{ executionId: string; instructorId: string; studentId: string } | null> {
    const ts = new Date(params.timestampIso).getTime();
    for (const exec of this.executions.values()) {
      if (
        exec.schoolId === params.schoolId &&
        exec.vehicleId === params.vehicleId &&
        exec.actualStartAtUtc &&
        exec.instructorId
      ) {
        const start = new Date(exec.actualStartAtUtc).getTime();
        const end = exec.actualEndAtUtc ? new Date(exec.actualEndAtUtc).getTime() : Date.now();
        if (ts >= start && ts <= end) {
          return {
            executionId: exec.id,
            instructorId: exec.instructorId,
            studentId: exec.studentId,
          };
        }
      }
    }
    return null;
  }

  /**
   * Authoritative practised-vehicle history for Phase 9 DL_TEST_VEHICLE_RESERVATION.
   */
  async getMostPractisedVehiclesForStudent(params: {
    schoolId: string;
    studentId: string;
  }): Promise<readonly { vehicleId: string; completedLessonCount: number }[]> {
    const counts = new Map<string, number>();
    for (const exec of this.executions.values()) {
      if (
        exec.schoolId === params.schoolId &&
        exec.studentId === params.studentId &&
        exec.status === SessionExecutionStatus.COMPLETED &&
        exec.vehicleId
      ) {
        counts.set(exec.vehicleId, (counts.get(exec.vehicleId) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([vehicleId, completedLessonCount]) => ({ vehicleId, completedLessonCount }))
      .sort((a, b) => b.completedLessonCount - a.completedLessonCount);
  }

  listWorkRecords(schoolId: string): CompletedWorkRecordDto[] {
    return [...this.workRecords.values()].filter((w) => w.schoolId === schoolId);
  }

  listExecutions(schoolId: string): SessionExecutionDto[] {
    return [...this.executions.values()].filter((e) => e.schoolId === schoolId);
  }
}
