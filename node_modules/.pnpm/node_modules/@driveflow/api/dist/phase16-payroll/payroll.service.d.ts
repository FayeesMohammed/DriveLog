import { DeductionProposalSourceType, DisbursementStatus, IAuditLogService, IIdempotencyService, IOutboxService, PayrollBatchDto, PayrollBatchType, PayrollDeductionProposalDto, PayrollEntryDto, PayrollPayeeType, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SessionOutcomeMatrixService } from '../phase3-settings/outcome-matrix.service.js';
import { PayoutAgreementService } from '../phase7-instructors/payout-agreement.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { SessionExecutionService } from '../phase10-sessions/session-execution.service.js';
import { Phase15FinanceService } from '../phase15-finance/finance.service.js';
export declare class PayrollError extends Error {
    constructor(message: string);
}
export declare class Phase16PayrollService {
    private readonly authz;
    private readonly outcomeMatrix;
    private readonly payoutAgreements;
    private readonly fleetService;
    private readonly sessionExecutions;
    private readonly financeService;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly batches;
    private readonly deductionProposals;
    private readonly claimedWorkRecordIds;
    private readonly batchSeq;
    constructor(authz: AuthorizationService, outcomeMatrix: SessionOutcomeMatrixService, payoutAgreements: PayoutAgreementService, fleetService: FleetService, sessionExecutions: SessionExecutionService, financeService: Phase15FinanceService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    createBatch(ctx: SchoolOperationContext, input: {
        branchId?: string | null;
        batchType: PayrollBatchType;
        periodStart: string;
        periodEnd: string;
        payDate: string;
        currency?: string;
        notes?: string | null;
    }): Promise<PayrollBatchDto>;
    calculateInstructorBatch(ctx: SchoolOperationContext, batchId: string): Promise<PayrollBatchDto>;
    addManualStaffSalaryEntry(ctx: SchoolOperationContext, input: {
        batchId: string;
        staffUserId: string;
        amount: string;
        description: string;
    }): Promise<PayrollBatchDto>;
    proposeDeduction(ctx: SchoolOperationContext, input: {
        branchId: string;
        instructorId: string;
        sourceType: DeductionProposalSourceType;
        sourceRecordId?: string | null;
        evidenceDocumentIds: readonly string[];
        proposedAmount: string;
        currency?: string;
        justification: string;
    }): Promise<PayrollDeductionProposalDto>;
    reviewDeductionProposal(ctx: SchoolOperationContext, input: {
        proposalId: string;
        approve: boolean;
        rejectionReason?: string | null;
    }): Promise<PayrollDeductionProposalDto>;
    approveAndHandoffToPhase15(ctx: SchoolOperationContext, batchId: string, idempotencyKey: string): Promise<PayrollBatchDto>;
    handlePhase15DisbursementUpdate(ctx: SchoolOperationContext, input: {
        batchId: string;
        payrollEntryId: string;
        status: DisbursementStatus.SETTLED | DisbursementStatus.FAILED | DisbursementStatus.REVERSED;
        bankReference?: string | null;
        failureReason?: string | null;
    }): Promise<PayrollBatchDto>;
    addRetroAdjustmentToOpenBatch(ctx: SchoolOperationContext, input: {
        openBatchId: string;
        payeeType: PayrollPayeeType;
        payeeId: string;
        amount: string;
        description: string;
    }): Promise<PayrollBatchDto>;
    getMyPayslips(ctx: SchoolOperationContext, instructorId: string): Promise<PayrollEntryDto[]>;
}
//# sourceMappingURL=payroll.service.d.ts.map