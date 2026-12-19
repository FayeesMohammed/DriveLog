import { ExistingLicenceStatus } from './phase5-enquiries.js';
export declare enum MigrationBatchStatus {
    STAGED = "STAGED",
    PREVIEWED = "PREVIEWED",
    VALIDATION_FAILED = "VALIDATION_FAILED",
    COMMITTED = "COMMITTED",
    ROLLED_BACK = "ROLLED_BACK"
}
export interface LegacyStudentMigrationRow {
    readonly legacyRef: string;
    readonly branchId: string;
    readonly fullName: string;
    readonly phone: string;
    readonly existingLicenceStatus: ExistingLicenceStatus;
    readonly llNumber?: string | null;
    readonly llIssueDate?: string | null;
    readonly llValidUntil?: string | null;
    readonly vehicleCategory: string;
    readonly remainingLessonCredits: number;
    readonly openingReceivableAmount: string;
    readonly openingGovtFeePendingAmount: string;
    readonly openingAdvanceCreditAmount: string;
}
export interface MigrationPreviewErrorDto {
    readonly legacyRef: string;
    readonly severity: 'ERROR' | 'WARNING';
    readonly message: string;
}
export interface MigrationReconciliationDto {
    readonly migrationBatchId: string;
    readonly sourceStudentCount: number;
    readonly importedStudentCount: number;
    readonly sourceLlCount: number;
    readonly importedLlCount: number;
    readonly llDateRequiresVerificationCount: number;
    readonly sourceRemainingCredits: number;
    readonly importedRemainingCredits: number;
    readonly sourceOpeningReceivables: string;
    readonly importedOpeningReceivables: string;
    readonly sourceOpeningGovtFees: string;
    readonly importedOpeningGovtFees: string;
    readonly balanced: boolean;
}
export interface MigrationBatchDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly status: MigrationBatchStatus;
    readonly totalRows: number;
    readonly errors: readonly MigrationPreviewErrorDto[];
    readonly warnings: readonly MigrationPreviewErrorDto[];
    readonly reconciliation: MigrationReconciliationDto | null;
    readonly createdById: string;
    readonly committedAtUtc: string | null;
    readonly rolledBackAtUtc: string | null;
    readonly createdAtUtc: string;
}
//# sourceMappingURL=phase20-migration.d.ts.map