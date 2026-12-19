import crypto from 'node:crypto';
import {
  AuditAction,
  BreakdownSeverity,
  FineAttributionSource,
  FineResponsibilityStatus,
  FineStatus,
  IAuditLogService,
  IIdempotencyService,
  IOutboxService,
  ISessionExecutionLookupPort,
  PriorityClass,
  RepeatBreakdownSummaryDto,
  SchoolOperationContext,
  SimulatorResourceDto,
  TransmissionType,
  VehicleDocEnforcementMode,
  VehicleDocStatus,
  VehicleDocumentDto,
  VehicleDto,
  VehicleExpenseReferenceDto,
  VehicleFineDto,
  VehicleInspectionDto,
  VehicleOperationalStatus,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { formatMinorToDecimal, parseDecimalToMinor } from '../phase4-courses/decimal.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class FleetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FleetError';
  }
}

export class FleetService {
  private readonly vehicles = new Map<string, VehicleDto>();
  private readonly simulators = new Map<string, SimulatorResourceDto>();
  private readonly documents = new Map<string, VehicleDocumentDto[]>();
  private readonly inspections = new Map<string, VehicleInspectionDto[]>();
  private readonly breakdowns = new Map<string, Array<{ id: string; vehicleId: string; severity: BreakdownSeverity; resolvedAt: string | null }>>();
  private readonly fines = new Map<string, VehicleFineDto>();
  private readonly expenses: VehicleExpenseReferenceDto[] = [];

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
    private readonly settings: SchoolSettingsService,
    private readonly sessionLookup: ISessionExecutionLookupPort,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private validateBranch(schoolId: string, branchId: string): void {
    const b = this.platformStore.branches.get(branchId);
    if (!b || b.schoolId !== schoolId) {
      throw new TenantAuthorizationError(`Branch ${branchId} does not belong to school`);
    }
  }

  async createVehicle(
    ctx: SchoolOperationContext,
    input: {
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
    },
  ): Promise<VehicleDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_FLEET');
    this.validateBranch(ctx.schoolId, input.branchId);

    const regNorm = input.registrationNumber.trim().toUpperCase();
    for (const v of this.vehicles.values()) {
      if (v.schoolId === ctx.schoolId && v.registrationNumber === regNorm) {
        throw new FleetError(`Duplicate registration number ${regNorm}`);
      }
    }

    const now = new Date().toISOString();
    const vehicle: VehicleDto = {
      id: `veh_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      registrationNumber: regNorm,
      make: input.make,
      model: input.model,
      year: input.year,
      fuelType: input.fuelType,
      seatingCapacity: input.seatingCapacity,
      vehicleCategory: input.vehicleCategory,
      transmissionType: input.transmissionType,
      hasDualControl: input.hasDualControl,
      currentOdometerKm: input.currentOdometerKm ?? 0,
      operationalStatus: VehicleOperationalStatus.AVAILABLE,
      createdAt: now,
      updatedAt: now,
    };
    this.vehicles.set(vehicle.id, vehicle);
    return vehicle;
  }

  async createSimulator(
    ctx: SchoolOperationContext,
    input: { branchId: string; stationCode: string; name: string; simulatorType: string },
  ): Promise<SimulatorResourceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SIMULATORS');
    this.validateBranch(ctx.schoolId, input.branchId);

    const sim: SimulatorResourceDto = {
      id: `sim_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      stationCode: input.stationCode.trim().toUpperCase(),
      name: input.name,
      simulatorType: input.simulatorType,
      operationalStatus: VehicleOperationalStatus.AVAILABLE,
      createdAt: new Date().toISOString(),
    };
    this.simulators.set(sim.id, sim);
    return sim;
  }

  async addVehicleDocument(
    ctx: SchoolOperationContext,
    params: {
      vehicleId: string;
      documentType: string;
      isMandatory: boolean;
      expiryDate: string;
      fileId: string;
    },
  ): Promise<VehicleDocumentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_VEHICLE_DOCUMENTS');
    const v = this.vehicles.get(params.vehicleId);
    if (!v || v.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Vehicle not found in school');
    }

    const doc: VehicleDocumentDto = {
      id: `vdoc_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      vehicleId: v.id,
      documentType: params.documentType,
      isMandatory: params.isMandatory,
      expiryDate: params.expiryDate,
      fileId: params.fileId,
      status: VehicleDocStatus.PENDING_VERIFICATION,
      verifiedBy: null,
    };
    const list = this.documents.get(v.id) ?? [];
    list.push(doc);
    this.documents.set(v.id, list);
    return doc;
  }

  async verifyVehicleDocument(
    ctx: SchoolOperationContext,
    vehicleId: string,
    documentId: string,
    status: VehicleDocStatus,
  ): Promise<VehicleDocumentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VERIFY_DOCUMENTS');
    const list = this.documents.get(vehicleId) ?? [];
    const idx = list.findIndex((d) => d.id === documentId && d.schoolId === ctx.schoolId);
    if (idx === -1) throw new TenantAuthorizationError('Vehicle document not found');

    const updated: VehicleDocumentDto = {
      ...list[idx],
      status,
      verifiedBy: ctx.actor.userId,
    };
    list[idx] = updated;
    return updated;
  }

  /**
   * Evaluates Phase 3 vehicleDocEnforcementMode (DISABLED | WARN | BLOCK)
   * for Phase 9 reservations and Phase 10 lesson starts.
   */
  checkDocumentEligibility(
    schoolId: string,
    vehicleId: string,
    asOfDate: Date = new Date(),
  ): { allowed: boolean; warning: string | null } {
    const v = this.vehicles.get(vehicleId);
    if (!v || v.schoolId !== schoolId) {
      throw new TenantAuthorizationError('Vehicle not found in school');
    }
    const mode = this.settings.resolveSetting<VehicleDocEnforcementMode>(
      schoolId,
      'vehicleDocEnforcementMode',
      v.branchId,
    ).value;

    const docs = (this.documents.get(vehicleId) ?? []).filter((d) => d.isMandatory);
    const hasInvalid =
      docs.length === 0 ||
      docs.some(
        (d) =>
          d.status === VehicleDocStatus.EXPIRED ||
          d.status === VehicleDocStatus.REJECTED ||
          d.status === VehicleDocStatus.PENDING_VERIFICATION ||
          new Date(d.expiryDate).getTime() <= asOfDate.getTime(),
      );

    if (!hasInvalid) return { allowed: true, warning: null };
    if (mode === VehicleDocEnforcementMode.BLOCK) {
      return { allowed: false, warning: 'Mandatory vehicle documents are missing, unverified, or expired' };
    }
    if (mode === VehicleDocEnforcementMode.WARN) {
      return { allowed: true, warning: 'WARN: Mandatory vehicle documents require attention' };
    }
    return { allowed: true, warning: null };
  }

  /**
   * Reservations keep status RESERVED (never IN_USE).
   */
  reserveVehicle(schoolId: string, vehicleId: string): VehicleDto {
    const v = this.vehicles.get(vehicleId);
    if (!v || v.schoolId !== schoolId) throw new TenantAuthorizationError('Vehicle not found');
    if (
      v.operationalStatus !== VehicleOperationalStatus.AVAILABLE &&
      v.operationalStatus !== VehicleOperationalStatus.RESERVED
    ) {
      throw new FleetError(`Vehicle ${vehicleId} is ${v.operationalStatus} and cannot be reserved`);
    }
    const elig = this.checkDocumentEligibility(schoolId, vehicleId);
    if (!elig.allowed) {
      throw new FleetError(elig.warning ?? 'Vehicle document check blocked reservation');
    }
    const updated: VehicleDto = {
      ...v,
      operationalStatus: VehicleOperationalStatus.RESERVED,
      updatedAt: new Date().toISOString(),
    };
    this.vehicles.set(vehicleId, updated);
    return updated;
  }

  /**
   * Only Phase 10 actual session-start transitions a vehicle to IN_USE.
   */
  async handlePhase10SessionStart(
    ctx: SchoolOperationContext,
    params: { idempotencyKey: string; vehicleId: string; startingOdometerKm: number },
  ): Promise<VehicleDto> {
    assertSchoolContext(ctx);
    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase8.sessionStart',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const v = this.vehicles.get(params.vehicleId);
        if (!v || v.schoolId !== ctx.schoolId) throw new TenantAuthorizationError('Vehicle not found');
        if (params.startingOdometerKm < 0) throw new FleetError('Odometer cannot be negative');

        const updated: VehicleDto = {
          ...v,
          operationalStatus: VehicleOperationalStatus.IN_USE,
          currentOdometerKm: Math.max(v.currentOdometerKm, params.startingOdometerKm),
          updatedAt: new Date().toISOString(),
        };
        this.vehicles.set(v.id, updated);
        return updated;
      },
    });
    return res.response;
  }

  /**
   * Urgent breakdown workflow: marks UNAVAILABLE and immediately emits CRITICAL events
   * to Phase 9 (reassignment) and Phase 17 (urgent alert).
   */
  async reportBreakdown(
    ctx: SchoolOperationContext,
    params: { vehicleId: string; severity: BreakdownSeverity; faultNotes: string },
  ): Promise<VehicleDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_REPORT_VEHICLE_BREAKDOWNS');
    const v = this.vehicles.get(params.vehicleId);
    if (!v || v.schoolId !== ctx.schoolId) throw new TenantAuthorizationError('Vehicle not found');

    const updated: VehicleDto = {
      ...v,
      operationalStatus: VehicleOperationalStatus.UNAVAILABLE,
      updatedAt: new Date().toISOString(),
    };
    this.vehicles.set(v.id, updated);

    const list = this.breakdowns.get(v.id) ?? [];
    list.push({
      id: `brk_${crypto.randomUUID()}`,
      vehicleId: v.id,
      severity: params.severity,
      resolvedAt: null,
    });
    this.breakdowns.set(v.id, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'VEHICLE_BREAKDOWN',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `brk-${v.id}-${crypto.randomUUID()}`,
      priority: PriorityClass.CRITICAL,
      producer: 'fleet-service',
      payload: {
        schoolId: ctx.schoolId,
        branchId: v.branchId,
        vehicleId: v.id,
        severity: params.severity,
      },
    });

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'VEHICLE_UNAVAILABLE',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `unavail-${v.id}-${crypto.randomUUID()}`,
      priority: PriorityClass.CRITICAL,
      producer: 'fleet-service',
      payload: { schoolId: ctx.schoolId, vehicleId: v.id },
    });

    return updated;
  }

  async recordInspection(
    ctx: SchoolOperationContext,
    params: {
      vehicleId: string;
      inspectionType: VehicleInspectionDto['inspectionType'];
      passed: boolean;
      failedMandatoryItems?: readonly string[];
    },
  ): Promise<VehicleInspectionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_COMPLETE_INSPECTIONS');
    const v = this.vehicles.get(params.vehicleId);
    if (!v || v.schoolId !== ctx.schoolId) throw new TenantAuthorizationError('Vehicle not found');

    const insp: VehicleInspectionDto = {
      id: `ins_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      vehicleId: v.id,
      inspectionType: params.inspectionType,
      passed: params.passed,
      failedMandatoryItems: params.failedMandatoryItems ?? [],
      inspectedBy: ctx.actor.userId,
      inspectedAt: new Date().toISOString(),
    };
    const list = this.inspections.get(v.id) ?? [];
    list.push(insp);
    this.inspections.set(v.id, list);

    if (!params.passed) {
      this.vehicles.set(v.id, {
        ...v,
        operationalStatus: VehicleOperationalStatus.UNAVAILABLE,
        updatedAt: new Date().toISOString(),
      });
      await this.outbox.enqueueInTransaction(null, {
        eventType: 'VEHICLE_INSPECTION_FAILED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: v.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `insp-fail-${insp.id}`,
        priority: PriorityClass.CRITICAL,
        producer: 'fleet-service',
        payload: { schoolId: ctx.schoolId, vehicleId: v.id, inspectionId: insp.id },
      });
    }

    return insp;
  }

  async clearVehicleForService(
    ctx: SchoolOperationContext,
    vehicleId: string,
  ): Promise<VehicleDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_CLEAR_VEHICLE_FOR_SERVICE');
    const v = this.vehicles.get(vehicleId);
    if (!v || v.schoolId !== ctx.schoolId) throw new TenantAuthorizationError('Vehicle not found');

    const list = this.inspections.get(vehicleId) ?? [];
    const latest = list[list.length - 1];
    if (!latest || !latest.passed) {
      throw new FleetError('Cannot clear vehicle for service without a passed inspection');
    }

    const cleared: VehicleDto = {
      ...v,
      operationalStatus: VehicleOperationalStatus.AVAILABLE,
      updatedAt: new Date().toISOString(),
    };
    this.vehicles.set(vehicleId, cleared);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'VEHICLE_CLEARED_FOR_SERVICE',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `clr-${vehicleId}-${crypto.randomUUID()}`,
      priority: PriorityClass.NORMAL,
      producer: 'fleet-service',
      payload: { schoolId: ctx.schoolId, vehicleId },
    });

    return cleared;
  }

  /**
   * Records a traffic fine/challan and automatically traces the driver via Phase 10 execution window.
   * Never auto-deducts from instructor payroll.
   */
  async recordFine(
    ctx: SchoolOperationContext,
    params: {
      vehicleId: string;
      challanReferenceNumber: string;
      violationType: string;
      violationTimestamp: string;
      location: string;
      amount: string;
      currency: string;
      dueDate: string;
      evidenceFileRef?: string | null;
    },
  ): Promise<VehicleFineDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_VEHICLE_FINES');
    const v = this.vehicles.get(params.vehicleId);
    if (!v || v.schoolId !== ctx.schoolId) throw new TenantAuthorizationError('Vehicle not found');

    const minor = parseDecimalToMinor(params.amount);
    if (minor < 0n) throw new FleetError('Fine amount cannot be negative');

    const exec = await this.sessionLookup.findExecutionByVehicleAndTime({
      schoolId: ctx.schoolId,
      vehicleId: v.id,
      timestampIso: params.violationTimestamp,
    });

    const fine: VehicleFineDto = {
      id: `fine_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      vehicleId: v.id,
      challanReferenceNumber: params.challanReferenceNumber,
      violationType: params.violationType,
      violationTimestamp: params.violationTimestamp,
      location: params.location,
      amount: formatMinorToDecimal(minor),
      currency: params.currency,
      dueDate: params.dueDate,
      status: FineStatus.UNPAID,
      evidenceFileRef: params.evidenceFileRef ?? null,
      phase15ExpenseReference: null,
      attributionSource: exec
        ? FineAttributionSource.PHASE_10_EXECUTION
        : FineAttributionSource.UNIDENTIFIED,
      attributedInstructorId: exec?.instructorId ?? null,
      attributedStudentId: exec?.studentId ?? null,
      phase10ExecutionId: exec?.executionId ?? null,
      responsibilityStatus: FineResponsibilityStatus.PENDING_REVIEW,
    };
    this.fines.set(fine.id, fine);

    this.expenses.push({
      id: `expref_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      vehicleId: v.id,
      category: 'VEHICLE_FINE',
      actualAmount: fine.amount,
      currency: fine.currency,
      phase15ExpenseId: null,
      recordedAt: new Date().toISOString(),
    });

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'VEHICLE_FINE_RECORDED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: v.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `fine-${fine.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'fleet-service',
      payload: { schoolId: ctx.schoolId, fineId: fine.id, vehicleId: v.id },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'VehicleFine',
      entityId: fine.id,
      afterMetadata: {
        attributionSource: fine.attributionSource,
        attributedInstructorId: fine.attributedInstructorId,
      },
    });

    return fine;
  }

  getFineById(schoolId: string, fineId: string): VehicleFineDto | null {
    const f = this.fines.get(fineId);
    if (!f || f.schoolId !== schoolId) return null;
    return f;
  }

  async updateFineResponsibility(
    ctx: SchoolOperationContext,
    fineId: string,
    responsibilityStatus: FineResponsibilityStatus,
  ): Promise<VehicleFineDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_FLEET');
    const f = this.fines.get(fineId);
    if (!f || f.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('VehicleFine not found in school');
    }
    const updated: VehicleFineDto = { ...f, responsibilityStatus };
    this.fines.set(fineId, updated);
    return updated;
  }

  getRepeatBreakdownRanking(schoolId: string): RepeatBreakdownSummaryDto[] {
    const out: RepeatBreakdownSummaryDto[] = [];
    for (const v of this.vehicles.values()) {
      if (v.schoolId !== schoolId) continue;
      const count = (this.breakdowns.get(v.id) ?? []).length;
      let costMinor = 0n;
      for (const e of this.expenses) {
        if (e.schoolId === schoolId && e.vehicleId === v.id) {
          costMinor += parseDecimalToMinor(e.actualAmount);
        }
      }
      out.push({
        vehicleId: v.id,
        registrationNumber: v.registrationNumber,
        breakdownCount: count,
        totalRunningCost: formatMinorToDecimal(costMinor),
      });
    }
    return out.sort((a, b) => b.breakdownCount - a.breakdownCount);
  }
}
