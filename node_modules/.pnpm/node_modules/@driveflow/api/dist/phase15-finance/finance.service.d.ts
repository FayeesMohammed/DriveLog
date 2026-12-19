import { CreditNoteDto, DisbursementDto, DisbursementSourceModule, DisbursementStatus, DisbursementType, DueBeforeTestEligibilityResult, GovernmentFeeRemittanceDto, IAuditLogService, IGuardianLinkLookupPort, IIdempotencyService, IInvoiceRequestPort, IOutboxService, IPaymentGateEligibilityPort, InstalmentDueType, InstalmentMilestone, InvoiceDto, InvoiceSourceType, OpeningBalanceMigrationRecordDto, PayeeReferenceDto, PayeeType, PaymentDto, PaymentMethod, PricingSnapshotDto, PrintableGstInvoiceDto, ReceiptDto, RevenueBreakdownReportDto, RevenueCategory, SchoolOperationContext, TaxProfileDto, TaxRegime } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class FinanceError extends Error {
    constructor(message: string);
}
export declare class Phase15FinanceService implements IPaymentGateEligibilityPort, IInvoiceRequestPort {
    private readonly authz;
    private readonly guardianLinks;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly taxProfiles;
    private readonly invoices;
    private readonly payments;
    private readonly receipts;
    private readonly creditNotes;
    private readonly remittances;
    private readonly payees;
    private readonly disbursements;
    private readonly openingBalances;
    private readonly invoiceSeq;
    private readonly receiptSeq;
    private readonly creditSeq;
    private readonly disbursementSeq;
    constructor(authz: AuthorizationService, guardianLinks: IGuardianLinkLookupPort, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    private nextSeq;
    configureTaxProfile(ctx: SchoolOperationContext, input: {
        branchId?: string | null;
        taxRegime: TaxRegime;
        legalName: string;
        gstin?: string | null;
        pan?: string | null;
        stateCode: string;
        invoicePrefix?: string;
        receiptPrefix?: string;
        creditNotePrefix?: string;
        fiscalYearStartMonth?: number;
    }): Promise<TaxProfileDto>;
    private resolveTaxProfile;
    private computeLineTax;
    requestInvoiceForSnapshot(ctx: SchoolOperationContext, input: {
        schoolId: string;
        branchId: string;
        studentId: string;
        referenceType: 'ENROLLMENT' | 'PURCHASE';
        referenceId: string;
        snapshot: PricingSnapshotDto;
    }): Promise<{
        invoiceId: string;
    }>;
    createAndIssueInvoice(ctx: SchoolOperationContext, input: {
        branchId: string;
        studentId: string;
        payerGuardianId?: string | null;
        sourceType: InvoiceSourceType;
        sourceId: string;
        currency: string;
        placeOfSupplyStateCode?: string;
        isTaxInclusive?: boolean;
        lines: readonly {
            description: string;
            revenueCategory: RevenueCategory;
            isGovernmentFee: boolean;
            dueBeforeTest: boolean;
            quantity?: number;
            unitPrice: string;
            discountAmount?: string;
            taxClassificationCode?: string;
            taxRatePercent?: number;
        }[];
        instalments?: readonly {
            label: string;
            amountDue: string;
            dueType: InstalmentDueType;
            dueDate?: string | null;
            dueMilestone?: InstalmentMilestone | null;
            isDueBeforeTest?: boolean;
        }[];
        idempotencyKey: string;
    }): Promise<InvoiceDto>;
    getPrintableGstInvoice(schoolId: string, invoiceId: string): PrintableGstInvoiceDto;
    recordPayment(ctx: SchoolOperationContext, input: {
        branchId: string;
        studentId: string;
        payerGuardianId?: string | null;
        invoiceId: string;
        amount: string;
        method: PaymentMethod;
        externalTransactionRef?: string | null;
        allocations?: readonly {
            lineItemId?: string;
            instalmentId?: string;
            amount: string;
        }[];
        idempotencyKey: string;
    }): Promise<{
        payment: PaymentDto;
        receipt: ReceiptDto;
        invoice: InvoiceDto;
    }>;
    checkDueBeforeTestEligibility(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string | null;
    }): Promise<DueBeforeTestEligibilityResult>;
    remitGovernmentFee(ctx: SchoolOperationContext, input: {
        remittanceId: string;
        rtoReceiptRef: string;
        licenceApplicationId?: string | null;
    }): Promise<GovernmentFeeRemittanceDto>;
    issueCreditNote(ctx: SchoolOperationContext, input: {
        invoiceId: string;
        reason: string;
        schoolFeeAdjustment: string;
        govtFeeAdjustment: string;
    }): Promise<CreditNoteDto>;
    createPayeeReference(ctx: SchoolOperationContext, input: {
        payeeType: PayeeType;
        externalEntityId: string;
        displayName: string;
        maskedAccountSummary: string;
    }): Promise<PayeeReferenceDto>;
    createDisbursement(ctx: SchoolOperationContext, input: {
        branchId: string;
        disbursementType: DisbursementType;
        payeeReferenceId: string;
        sourceModule: DisbursementSourceModule;
        sourceBatchId?: string | null;
        sourceRecordId?: string | null;
        vehicleId?: string | null;
        amount: string;
        currency: string;
        paymentMethod: PaymentMethod;
    }): Promise<DisbursementDto>;
    transitionDisbursementStatus(ctx: SchoolOperationContext, input: {
        disbursementId: string;
        status: DisbursementStatus.SETTLED | DisbursementStatus.FAILED | DisbursementStatus.REVERSED;
        bankReference?: string | null;
        failureReason?: string | null;
    }): Promise<DisbursementDto>;
    getRevenueBreakdownReport(ctx: SchoolOperationContext, branchId?: string | null): Promise<RevenueBreakdownReportDto>;
    importOpeningBalance(ctx: SchoolOperationContext, input: {
        branchId: string;
        migrationBatchId: string;
        studentId: string;
        legacyRef: string;
        openingReceivableAmount: string;
        openingGovtFeePendingAmount: string;
        openingAdvanceCreditAmount: string;
        asOfDate: string;
        commit: boolean;
    }): Promise<OpeningBalanceMigrationRecordDto>;
    rollbackOpeningBalance(ctx: SchoolOperationContext, recordId: string): Promise<OpeningBalanceMigrationRecordDto>;
    listDisbursements(schoolId: string): DisbursementDto[];
}
//# sourceMappingURL=finance.service.d.ts.map