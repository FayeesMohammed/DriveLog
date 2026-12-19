import crypto from 'node:crypto';
import {
  AnalyticsDatePreset,
  AnalyticsDateRangeDto,
  AnalyticsExportFormat,
  AnalyticsExportResultDto,
  AnalyticsOverviewDto,
  AuditAction,
  DisbursementStatus,
  DisbursementType,
  DlWaitStatus,
  FirstAttemptPassRateCardDto,
  IAuditLogService,
  IOutboxService,
  LLValidityStatus,
  LicenceApplicationType,
  OfficialTestResult,
  OfficialTestType,
  PriorityClass,
  SchoolOperationContext,
  SeparatePassRatesDto,
  SharedAnalyticsSnapshotDto,
  VehicleRunningCostDto,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import {
  formatMinorToDecimal,
  parseDecimalToMinor,
} from '../phase4-courses/decimal.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { SessionExecutionService } from '../phase10-sessions/session-execution.service.js';
import {
  LicenceApplicationService,
  addDaysToIsoDate,
  getTodayIsoInTimezone,
} from '../phase13-licence/licence-application.service.js';
import { Phase14TestService } from '../phase14-tests/test-assessment.service.js';
import { Phase15FinanceService } from '../phase15-finance/finance.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class AnalyticsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AnalyticsError';
  }
}

export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

export class Phase18AnalyticsService {
  private readonly snapshotsById = new Map<string, SharedAnalyticsSnapshotDto>();
  private readonly snapshotsByToken = new Map<string, SharedAnalyticsSnapshotDto>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly settingsService: SchoolSettingsService,
    private readonly fleetService: FleetService,
    private readonly sessionExecutions: SessionExecutionService,
    private readonly licenceApps: LicenceApplicationService,
    private readonly phase14Tests: Phase14TestService,
    private readonly financeService: Phase15FinanceService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  async resolveDateRange(
    schoolId: string,
    branchId: string | null,
    preset: AnalyticsDatePreset,
    customRange?: { startDateIso: string; endDateIso: string },
    nowUtc: Date = new Date(),
  ): Promise<AnalyticsDateRangeDto> {
    const tzSetting = await this.settingsService.resolveSetting(
      schoolId,
      'schoolTimezone',
      branchId ?? undefined,
    );
    const schoolTimezone = String(tzSetting.value || 'Asia/Kolkata');
    const todayIso = getTodayIsoInTimezone(schoolTimezone, nowUtc);

    if (preset === AnalyticsDatePreset.TODAY) {
      return {
        preset,
        startDateIso: todayIso,
        endDateIso: todayIso,
        schoolTimezone,
      };
    }
    if (preset === AnalyticsDatePreset.THIS_WEEK) {
      const [y, m, d] = todayIso.split('-').map(Number);
      const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      return {
        preset,
        startDateIso: addDaysToIsoDate(todayIso, diffToMonday),
        endDateIso: todayIso,
        schoolTimezone,
      };
    }
    if (preset === AnalyticsDatePreset.THIS_MONTH) {
      return {
        preset,
        startDateIso: `${todayIso.slice(0, 7)}-01`,
        endDateIso: todayIso,
        schoolTimezone,
      };
    }
    if (!customRange) {
      throw new AnalyticsError('customRange is required for CUSTOM preset');
    }
    return {
      preset,
      startDateIso: customRange.startDateIso,
      endDateIso: customRange.endDateIso,
      schoolTimezone,
    };
  }

  async getSeparateFirstAttemptPassRates(
    ctx: SchoolOperationContext,
    branchId?: string | null,
  ): Promise<SeparatePassRatesDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_TEST_ANALYTICS');

    const allTests = await this.phase14Tests.listOfficialTests(ctx);
    const filtered = branchId
      ? allTests.filter((t) => t.branchId === branchId)
      : allTests;

    const computeCard = (
      testType: OfficialTestType,
      labelType: 'LL_ONLINE_THEORY' | 'DL_PRACTICAL',
    ): FirstAttemptPassRateCardDto => {
      const firstAttempts = filtered.filter(
        (t) => t.testType === testType && t.attemptNumber === 1,
      );
      const passed = firstAttempts.filter(
        (t) => t.officialResult === OfficialTestResult.PASS,
      ).length;
      const failed = firstAttempts.filter(
        (t) => t.officialResult === OfficialTestResult.FAIL,
      ).length;
      const graded = passed + failed;
      const excluded = firstAttempts.length - graded;
      const passRatePercent =
        graded > 0 ? Math.round((passed / graded) * 10000) / 100 : null;
      return {
        testType: labelType,
        passedFirstAttempts: passed,
        gradedFirstAttempts: graded,
        passRatePercent,
        excludedCount: excluded,
        displayLabel:
          graded === 0
            ? 'No graded first attempts'
            : `${passRatePercent}% (${passed} / ${graded})`,
      };
    };

    return {
      llOnlineTheoryFirstAttempt: computeCard(
        OfficialTestType.LL_ONLINE_THEORY,
        'LL_ONLINE_THEORY',
      ),
      dlPracticalFirstAttempt: computeCard(
        OfficialTestType.DL_PRACTICAL,
        'DL_PRACTICAL',
      ),
    };
  }

  async getFleetRunningCosts(
    ctx: SchoolOperationContext,
    branchId?: string | null,
  ): Promise<VehicleRunningCostDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_FLEET_ANALYTICS');

    const repeatSummary = this.fleetService.getRepeatBreakdownRanking(
      ctx.schoolId,
    );
    const disbursements = this.financeService
      .listDisbursements(ctx.schoolId)
      .filter(
        (d) =>
          d.status === DisbursementStatus.SETTLED &&
          (d.disbursementType === DisbursementType.VEHICLE_EXPENSE ||
            d.disbursementType === DisbursementType.VEHICLE_FINE) &&
          (!branchId || d.branchId === branchId),
      );
    const executions = this.sessionExecutions.listExecutions(ctx.schoolId);

    return repeatSummary.map((veh) => {
      let totalMinor = parseDecimalToMinor(veh.totalRunningCost);
      for (const d of disbursements) {
        if (d.vehicleId === veh.vehicleId) {
          totalMinor += parseDecimalToMinor(d.amount);
        }
      }

      let kmDelta = 0;
      for (const ex of executions) {
        if (
          ex.vehicleId === veh.vehicleId &&
          ex.startingOdometerKm !== null &&
          ex.endingOdometerKm !== null &&
          ex.endingOdometerKm >= ex.startingOdometerKm
        ) {
          kmDelta += ex.endingOdometerKm - ex.startingOdometerKm;
        }
      }

      const costPerKm =
        kmDelta > 0
          ? formatMinorToDecimal(totalMinor / BigInt(kmDelta))
          : null;

      return {
        vehicleId: veh.vehicleId,
        registrationNumber: veh.registrationNumber,
        expenseAndFineDisbursements: formatMinorToDecimal(totalMinor),
        totalOdometerKmDelta: kmDelta,
        costPerKm,
      };
    });
  }

  async getOverview(
    ctx: SchoolOperationContext,
    input: {
      branchId?: string | null;
      preset: AnalyticsDatePreset;
      customRange?: { startDateIso: string; endDateIso: string };
      nowUtc?: Date;
    },
  ): Promise<AnalyticsOverviewDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_DASHBOARD');

    const branchId = input.branchId ?? null;
    const dateRange = await this.resolveDateRange(
      ctx.schoolId,
      branchId,
      input.preset,
      input.customRange,
      input.nowUtc,
    );
    const passRates = await this.getSeparateFirstAttemptPassRates(
      ctx,
      branchId,
    );
    const incomeBreakdown = await this.financeService.getRevenueBreakdownReport(
      ctx,
      branchId,
    );
    const fleetRunningCosts = await this.getFleetRunningCosts(ctx, branchId);
    const repeatBreakdowns = this.fleetService.getRepeatBreakdownRanking(
      ctx.schoolId,
    );

    const llPipe = await this.licenceApps.getPipeline(
      ctx,
      LicenceApplicationType.LEARNER_LICENCE,
      branchId,
    );
    const dlPipe = await this.licenceApps.getPipeline(
      ctx,
      LicenceApplicationType.DRIVING_LICENCE,
      branchId,
    );
    const llRecords = this.licenceApps.listLlValidityRecords(
      ctx.schoolId,
      branchId,
    );
    const expiringLlCount = llRecords.filter(
      (ll) =>
        ll.validityStatus === LLValidityStatus.EXPIRING_SOON ||
        ll.validityStatus === LLValidityStatus.EXPIRING_TODAY,
    ).length;
    const dlEligibleCount = llRecords.filter(
      (ll) => ll.dlWaitStatus === DlWaitStatus.ELIGIBLE,
    ).length;

    return {
      schoolId: ctx.schoolId,
      branchId,
      dateRange,
      passRates,
      incomeBreakdown,
      fleetRunningCosts,
      repeatBreakdowns,
      licencePipelineSummary: {
        totalApplications:
          llPipe.applications.length + dlPipe.applications.length,
        expiringLlCount,
        dlEligibleCount,
      },
    };
  }

  async createSharedSnapshot(
    ctx: SchoolOperationContext,
    input: {
      branchId?: string | null;
      title: string;
      preset: AnalyticsDatePreset;
      expiresInHours?: number;
      nowUtc?: Date;
    },
  ): Promise<SharedAnalyticsSnapshotDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_SHARE_REPORTS');

    const overview = await this.getOverview(ctx, {
      branchId: input.branchId ?? null,
      preset: input.preset,
      nowUtc: input.nowUtc,
    });

    const aggregatePayloadJson: Record<string, unknown> = {
      preset: overview.dateRange.preset,
      startDateIso: overview.dateRange.startDateIso,
      endDateIso: overview.dateRange.endDateIso,
      llFirstAttemptPassRate:
        overview.passRates.llOnlineTheoryFirstAttempt.displayLabel,
      dlFirstAttemptPassRate:
        overview.passRates.dlPracticalFirstAttempt.displayLabel,
      operatingRevenue: overview.incomeBreakdown.totalSchoolOperatingRevenue,
      governmentFeesCollected:
        overview.incomeBreakdown.governmentFeesCollected,
    };

    const textSummary = [
      `${input.title} (${overview.dateRange.startDateIso} to ${overview.dateRange.endDateIso})`,
      `LL Theory 1st Attempt: ${overview.passRates.llOnlineTheoryFirstAttempt.displayLabel}`,
      `DL Practical 1st Attempt: ${overview.passRates.dlPracticalFirstAttempt.displayLabel}`,
      `Operating Revenue: ${overview.incomeBreakdown.currency} ${overview.incomeBreakdown.totalSchoolOperatingRevenue}`,
      `Govt Fees (Pass-through): ${overview.incomeBreakdown.currency} ${overview.incomeBreakdown.governmentFeesCollected}`,
    ].join('\n');

    const now = input.nowUtc ?? new Date();
    const expiresAt = new Date(
      now.getTime() + (input.expiresInHours ?? 24) * 3_600_000,
    ).toISOString();

    const snap: SharedAnalyticsSnapshotDto = {
      id: `snap_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId ?? null,
      token: crypto.randomBytes(24).toString('hex'),
      title: input.title,
      aggregatePayloadJson,
      textSummary,
      createdById: ctx.actor.userId,
      expiresAtUtc: expiresAt,
      revokedAtUtc: null,
      createdAtUtc: now.toISOString(),
    };
    this.snapshotsById.set(snap.id, snap);
    this.snapshotsByToken.set(snap.token, snap);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'ANALYTICS_SNAPSHOT_SHARED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: input.branchId ?? undefined,
      correlationId: ctx.correlationId,
      idempotencyKey: `snap-shr-${snap.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase18-analytics-service',
      payload: {
        schoolId: ctx.schoolId,
        snapshotId: snap.id,
        expiresAtUtc: snap.expiresAtUtc,
      },
    });

    return snap;
  }

  getSharedSnapshotByToken(
    token: string,
    nowUtc: Date = new Date(),
  ): SharedAnalyticsSnapshotDto {
    const snap = this.snapshotsByToken.get(token);
    if (!snap) {
      throw new AnalyticsError('Snapshot not found');
    }
    if (snap.revokedAtUtc) {
      throw new AnalyticsError('Snapshot has been revoked');
    }
    if (new Date(snap.expiresAtUtc).getTime() <= nowUtc.getTime()) {
      throw new AnalyticsError('Snapshot has expired');
    }
    return snap;
  }

  async revokeSharedSnapshot(
    ctx: SchoolOperationContext,
    snapshotId: string,
  ): Promise<SharedAnalyticsSnapshotDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_SHARE_REPORTS');
    const snap = this.snapshotsById.get(snapshotId);
    if (!snap || snap.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Snapshot not found in school');
    }
    const revoked: SharedAnalyticsSnapshotDto = {
      ...snap,
      revokedAtUtc: new Date().toISOString(),
    };
    this.snapshotsById.set(revoked.id, revoked);
    this.snapshotsByToken.set(revoked.token, revoked);
    return revoked;
  }

  async exportReport(
    ctx: SchoolOperationContext,
    input: {
      reportKey: string;
      format: AnalyticsExportFormat;
      headers: readonly string[];
      rows: readonly (readonly unknown[])[];
      branchId?: string | null;
    },
  ): Promise<AnalyticsExportResultDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_EXPORT_REPORTS');

    const exportId = `exp_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    let content = '';

    if (input.format === AnalyticsExportFormat.CSV) {
      const headerLine = input.headers.map(sanitizeCsvCell).join(',');
      const bodyLines = input.rows.map((r) => r.map(sanitizeCsvCell).join(','));
      content = [headerLine, ...bodyLines].join('\n');
    } else if (input.format === AnalyticsExportFormat.JSON) {
      content = JSON.stringify({
        reportKey: input.reportKey,
        headers: input.headers,
        rows: input.rows,
      });
    } else {
      content = `PDF_REPORT:${input.reportKey}:ROWS=${input.rows.length}`;
    }

    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'ReportExportAudit',
      entityId: exportId,
      afterMetadata: {
        reportKey: input.reportKey,
        format: input.format,
        rowCount: input.rows.length,
      },
    });

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'REPORT_EXPORTED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: input.branchId ?? undefined,
      correlationId: ctx.correlationId,
      idempotencyKey: `rep-exp-${exportId}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase18-analytics-service',
      payload: {
        schoolId: ctx.schoolId,
        exportId,
        reportKey: input.reportKey,
        format: input.format,
        rowCount: input.rows.length,
      },
    });

    return {
      exportId,
      format: input.format,
      reportKey: input.reportKey,
      rowCount: input.rows.length,
      content,
      exportedAtUtc: now,
    };
  }
}
