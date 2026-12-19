import { RevenueBreakdownReportDto } from './phase15-finance.js';
import { RepeatBreakdownSummaryDto } from './phase8-fleet.js';
export declare enum AnalyticsDatePreset {
    TODAY = "TODAY",
    THIS_WEEK = "THIS_WEEK",
    THIS_MONTH = "THIS_MONTH",
    CUSTOM = "CUSTOM"
}
export declare enum AnalyticsExportFormat {
    CSV = "CSV",
    JSON = "JSON",
    PDF = "PDF"
}
export interface AnalyticsDateRangeDto {
    readonly preset: AnalyticsDatePreset;
    readonly startDateIso: string;
    readonly endDateIso: string;
    readonly schoolTimezone: string;
}
export interface FirstAttemptPassRateCardDto {
    readonly testType: 'LL_ONLINE_THEORY' | 'DL_PRACTICAL';
    readonly passedFirstAttempts: number;
    readonly gradedFirstAttempts: number;
    readonly passRatePercent: number | null;
    readonly excludedCount: number;
    readonly displayLabel: string;
}
export interface SeparatePassRatesDto {
    readonly llOnlineTheoryFirstAttempt: FirstAttemptPassRateCardDto;
    readonly dlPracticalFirstAttempt: FirstAttemptPassRateCardDto;
}
export interface VehicleRunningCostDto {
    readonly vehicleId: string;
    readonly registrationNumber: string;
    readonly expenseAndFineDisbursements: string;
    readonly totalOdometerKmDelta: number;
    readonly costPerKm: string | null;
}
export interface AnalyticsOverviewDto {
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly dateRange: AnalyticsDateRangeDto;
    readonly passRates: SeparatePassRatesDto;
    readonly incomeBreakdown: RevenueBreakdownReportDto;
    readonly fleetRunningCosts: readonly VehicleRunningCostDto[];
    readonly repeatBreakdowns: readonly RepeatBreakdownSummaryDto[];
    readonly licencePipelineSummary: {
        readonly totalApplications: number;
        readonly expiringLlCount: number;
        readonly dlEligibleCount: number;
    };
}
export interface SharedAnalyticsSnapshotDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly token: string;
    readonly title: string;
    readonly aggregatePayloadJson: Record<string, unknown>;
    readonly textSummary: string;
    readonly createdById: string;
    readonly expiresAtUtc: string;
    readonly revokedAtUtc: string | null;
    readonly createdAtUtc: string;
}
export interface AnalyticsExportResultDto {
    readonly exportId: string;
    readonly format: AnalyticsExportFormat;
    readonly reportKey: string;
    readonly rowCount: number;
    readonly content: string;
    readonly exportedAtUtc: string;
}
//# sourceMappingURL=phase18-analytics.d.ts.map