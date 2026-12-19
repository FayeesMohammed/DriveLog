import { FineResponsibilityStatus } from './phase8-fleet.js';
import { SessionOutcomeCode } from './phase3-settings.js';
export declare enum PayrollBatchType {
    INSTRUCTOR_PAYOUT = "INSTRUCTOR_PAYOUT",
    STAFF_SALARY = "STAFF_SALARY",
    MIXED = "MIXED"
}
export declare enum PayrollBatchStatus {
    DRAFT = "DRAFT",
    CALCULATED = "CALCULATED",
    UNDER_REVIEW = "UNDER_REVIEW",
    APPROVED = "APPROVED",
    SENT_TO_DISBURSEMENT = "SENT_TO_DISBURSEMENT",
    PARTIALLY_SETTLED = "PARTIALLY_SETTLED",
    SETTLED = "SETTLED",
    FAILED_ACTION_REQUIRED = "FAILED_ACTION_REQUIRED",
    CLOSED = "CLOSED"
}
export declare enum PayrollPayeeType {
    INSTRUCTOR = "INSTRUCTOR",
    STAFF = "STAFF"
}
export declare enum PayrollEntryDisbursementStatus {
    NOT_SENT = "NOT_SENT",
    PENDING_EXECUTION = "PENDING_EXECUTION",
    PROCESSING = "PROCESSING",
    SETTLED = "SETTLED",
    FAILED = "FAILED",
    REVERSED = "REVERSED"
}
export declare enum PayrollLineType {
    WORK_UNIT = "WORK_UNIT",
    FIXED_SALARY_BASE = "FIXED_SALARY_BASE",
    BONUS_OR_ALLOWANCE = "BONUS_OR_ALLOWANCE",
    RETRO_ADJUSTMENT = "RETRO_ADJUSTMENT",
    APPROVED_DEDUCTION = "APPROVED_DEDUCTION"
}
export declare enum DeductionProposalSourceType {
    VEHICLE_FINE = "VEHICLE_FINE",
    VEHICLE_EXPENSE = "VEHICLE_EXPENSE",
    ADVANCE_RECOVERY = "ADVANCE_RECOVERY",
    OTHER = "OTHER"
}
export declare enum DeductionProposalStatus {
    PENDING_REVIEW = "PENDING_REVIEW",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    APPLIED = "APPLIED",
    REVERSED = "REVERSED"
}
export interface PayrollLineItemDto {
    readonly id: string;
    readonly schoolId: string;
    readonly payrollEntryId: string;
    readonly lineType: PayrollLineType;
    readonly sourceWorkRecordId: string | null;
    readonly sessionOutcome: SessionOutcomeCode | null;
    readonly quantity: string;
    readonly unitRate: string;
    readonly amount: string;
    readonly description: string;
}
export interface PayrollEntryDto {
    readonly id: string;
    readonly schoolId: string;
    readonly batchId: string;
    readonly payeeType: PayrollPayeeType;
    readonly payeeId: string;
    readonly payoutAgreementVersionId: string | null;
    readonly agreementSnapshotJson: Record<string, unknown>;
    readonly grossAmount: string;
    readonly additionsAmount: string;
    readonly deductionsAmount: string;
    readonly netPayableAmount: string;
    readonly disbursementStatus: PayrollEntryDisbursementStatus;
    readonly phase15DisbursementId: string | null;
    readonly phase15BankRef: string | null;
    readonly settledAtUtc: string | null;
    readonly failureReason: string | null;
    readonly payslipStorageKey: string | null;
    readonly lineItems: readonly PayrollLineItemDto[];
    readonly createdAtUtc: string;
    readonly updatedAtUtc: string;
}
export interface PayrollBatchDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly batchNumber: string;
    readonly batchType: PayrollBatchType;
    readonly periodStart: string;
    readonly periodEnd: string;
    readonly payDate: string;
    readonly currency: string;
    readonly status: PayrollBatchStatus;
    readonly grossTotal: string;
    readonly totalAdditions: string;
    readonly totalDeductions: string;
    readonly netPayableTotal: string;
    readonly calculatedById: string | null;
    readonly calculatedAtUtc: string | null;
    readonly approvedById: string | null;
    readonly approvedAtUtc: string | null;
    readonly closedAtUtc: string | null;
    readonly notes: string | null;
    readonly entries: readonly PayrollEntryDto[];
}
export interface PayrollDeductionProposalDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly instructorId: string;
    readonly sourceType: DeductionProposalSourceType;
    readonly sourceRecordId: string | null;
    readonly responsibilityStatusSnapshot: FineResponsibilityStatus;
    readonly evidenceDocumentIds: readonly string[];
    readonly proposedAmount: string;
    readonly currency: string;
    readonly justification: string;
    readonly status: DeductionProposalStatus;
    readonly proposedById: string;
    readonly reviewedById: string | null;
    readonly reviewedAtUtc: string | null;
    readonly appliedToPayrollEntryId: string | null;
    readonly rejectionReason: string | null;
}
//# sourceMappingURL=phase16-payroll.d.ts.map