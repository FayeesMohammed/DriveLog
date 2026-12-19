import { AnalyticsDatePreset, AnalyticsDateRangeDto, AnalyticsExportFormat, AnalyticsExportResultDto, AnalyticsOverviewDto, IAuditLogService, IOutboxService, SchoolOperationContext, SeparatePassRatesDto, SharedAnalyticsSnapshotDto, VehicleRunningCostDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { SessionExecutionService } from '../phase10-sessions/session-execution.service.js';
import { LicenceApplicationService } from '../phase13-licence/licence-application.service.js';
import { Phase14TestService } from '../phase14-tests/test-assessment.service.js';
import { Phase15FinanceService } from '../phase15-finance/finance.service.js';
export declare class AnalyticsError extends Error {
    constructor(message: string);
}
export declare function sanitizeCsvCell(value: unknown): string;
export declare class Phase18AnalyticsService {
    private readonly authz;
    private readonly settingsService;
    private readonly fleetService;
    private readonly sessionExecutions;
    private readonly licenceApps;
    private readonly phase14Tests;
    private readonly financeService;
    private readonly auditLog;
    private readonly outbox;
    private readonly snapshotsById;
    private readonly snapshotsByToken;
    constructor(authz: AuthorizationService, settingsService: SchoolSettingsService, fleetService: FleetService, sessionExecutions: SessionExecutionService, licenceApps: LicenceApplicationService, phase14Tests: Phase14TestService, financeService: Phase15FinanceService, auditLog: IAuditLogService, outbox: IOutboxService);
    resolveDateRange(schoolId: string, branchId: string | null, preset: AnalyticsDatePreset, customRange?: {
        startDateIso: string;
        endDateIso: string;
    }, nowUtc?: Date): Promise<AnalyticsDateRangeDto>;
    getSeparateFirstAttemptPassRates(ctx: SchoolOperationContext, branchId?: string | null): Promise<SeparatePassRatesDto>;
    getFleetRunningCosts(ctx: SchoolOperationContext, branchId?: string | null): Promise<VehicleRunningCostDto[]>;
    getOverview(ctx: SchoolOperationContext, input: {
        branchId?: string | null;
        preset: AnalyticsDatePreset;
        customRange?: {
            startDateIso: string;
            endDateIso: string;
        };
        nowUtc?: Date;
    }): Promise<AnalyticsOverviewDto>;
    createSharedSnapshot(ctx: SchoolOperationContext, input: {
        branchId?: string | null;
        title: string;
        preset: AnalyticsDatePreset;
        expiresInHours?: number;
        nowUtc?: Date;
    }): Promise<SharedAnalyticsSnapshotDto>;
    getSharedSnapshotByToken(token: string, nowUtc?: Date): SharedAnalyticsSnapshotDto;
    revokeSharedSnapshot(ctx: SchoolOperationContext, snapshotId: string): Promise<SharedAnalyticsSnapshotDto>;
    exportReport(ctx: SchoolOperationContext, input: {
        reportKey: string;
        format: AnalyticsExportFormat;
        headers: readonly string[];
        rows: readonly (readonly unknown[])[];
        branchId?: string | null;
    }): Promise<AnalyticsExportResultDto>;
}
//# sourceMappingURL=analytics.service.d.ts.map