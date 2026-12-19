export declare enum TaxRegime {
    GST_IN = "GST_IN",
    STANDARD_TAX = "STANDARD_TAX",
    TAX_EXEMPT = "TAX_EXEMPT"
}
export declare enum SupplyType {
    INTRA_STATE = "INTRA_STATE",
    INTER_STATE = "INTER_STATE",
    EXEMPT = "EXEMPT",
    PURE_AGENT_GOVT_FEE = "PURE_AGENT_GOVT_FEE"
}
export declare enum InvoiceSourceType {
    ENROLLMENT = "ENROLLMENT",
    STANDALONE_PURCHASE = "STANDALONE_PURCHASE",
    TRIAL_LESSON = "TRIAL_LESSON",
    EXTRA_LESSON = "EXTRA_LESSON",
    LICENCE_SERVICE = "LICENCE_SERVICE",
    GOVERNMENT_FEE_ONLY = "GOVERNMENT_FEE_ONLY",
    MIGRATION_OPENING_BALANCE = "MIGRATION_OPENING_BALANCE"
}
export declare enum InvoiceStatus {
    DRAFT = "DRAFT",
    ISSUED = "ISSUED",
    PARTIALLY_PAID = "PARTIALLY_PAID",
    PAID = "PAID",
    OVERDUE = "OVERDUE",
    VOID = "VOID"
}
export declare enum RevenueCategory {
    COURSE_FEE = "COURSE_FEE",
    EXTRA_LESSON = "EXTRA_LESSON",
    LICENCE_SERVICE = "LICENCE_SERVICE",
    REFRESHER_LESSON = "REFRESHER_LESSON",
    TRIAL_LESSON = "TRIAL_LESSON",
    ADD_ON = "ADD_ON",
    GOVT_FEE = "GOVT_FEE"
}
export declare enum InstalmentDueType {
    CALENDAR_DATE = "CALENDAR_DATE",
    MILESTONE = "MILESTONE",
    CALENDAR_OR_MILESTONE_EARLIEST = "CALENDAR_OR_MILESTONE_EARLIEST"
}
export declare enum InstalmentMilestone {
    ON_ENROLLMENT = "ON_ENROLLMENT",
    BEFORE_LL_TEST = "BEFORE_LL_TEST",
    BEFORE_DL_TEST = "BEFORE_DL_TEST",
    BEFORE_COURSE_COMPLETION = "BEFORE_COURSE_COMPLETION",
    CUSTOM = "CUSTOM"
}
export declare enum InstalmentStatus {
    PENDING = "PENDING",
    PARTIALLY_PAID = "PARTIALLY_PAID",
    PAID = "PAID",
    OVERDUE = "OVERDUE",
    WAIVED = "WAIVED"
}
export declare enum PaymentMethod {
    CASH = "CASH",
    UPI = "UPI",
    CARD = "CARD",
    BANK_TRANSFER = "BANK_TRANSFER",
    ONLINE_GATEWAY = "ONLINE_GATEWAY",
    CHEQUE = "CHEQUE",
    ADJUSTMENT = "ADJUSTMENT"
}
export declare enum PaymentStatus {
    RECORDED = "RECORDED",
    CONFIRMED = "CONFIRMED",
    FAILED = "FAILED",
    REVERSED = "REVERSED"
}
export declare enum GovtFeeRemittanceStatus {
    COLLECTED_PENDING_REMITTANCE = "COLLECTED_PENDING_REMITTANCE",
    REMITTED = "REMITTED",
    REFUNDED = "REFUNDED",
    ADJUSTED = "ADJUSTED"
}
export declare enum PayeeType {
    INSTRUCTOR = "INSTRUCTOR",
    STAFF = "STAFF",
    RTO_AUTHORITY = "RTO_AUTHORITY",
    SUPPLIER = "SUPPLIER",
    STUDENT_REFUND = "STUDENT_REFUND",
    OTHER = "OTHER"
}
export declare enum DisbursementType {
    INSTRUCTOR_PAYOUT = "INSTRUCTOR_PAYOUT",
    STAFF_SALARY = "STAFF_SALARY",
    VEHICLE_FINE = "VEHICLE_FINE",
    VEHICLE_EXPENSE = "VEHICLE_EXPENSE",
    SUPPLIER_PAYMENT = "SUPPLIER_PAYMENT",
    REFUND = "REFUND"
}
export declare enum DisbursementSourceModule {
    PHASE_16_PAYROLL = "PHASE_16_PAYROLL",
    PHASE_8_VEHICLE_FINE = "PHASE_8_VEHICLE_FINE",
    PHASE_8_VEHICLE_EXPENSE = "PHASE_8_VEHICLE_EXPENSE",
    PHASE_15_REFUND = "PHASE_15_REFUND",
    MANUAL_SUPPLIER = "MANUAL_SUPPLIER"
}
export declare enum DisbursementStatus {
    DRAFT = "DRAFT",
    PENDING_EXECUTION = "PENDING_EXECUTION",
    PROCESSING = "PROCESSING",
    SETTLED = "SETTLED",
    FAILED = "FAILED",
    REVERSED = "REVERSED",
    CANCELLED = "CANCELLED"
}
export declare enum OpeningBalanceStatus {
    PREVIEW = "PREVIEW",
    IMPORTED = "IMPORTED",
    REVERSED = "REVERSED"
}
export interface TaxProfileDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly taxRegime: TaxRegime;
    readonly legalName: string;
    readonly gstin: string | null;
    readonly pan: string | null;
    readonly stateCode: string;
    readonly invoicePrefix: string;
    readonly receiptPrefix: string;
    readonly creditNotePrefix: string;
    readonly fiscalYearStartMonth: number;
    readonly updatedAtUtc: string;
}
export interface TaxCalculationSnapshotDto {
    readonly taxClassificationCode: string;
    readonly isTaxInclusive: boolean;
    readonly placeOfSupplyStateCode: string;
    readonly supplyType: SupplyType;
    readonly taxableBase: string;
    readonly cgstRate: string;
    readonly cgstAmount: string;
    readonly sgstRate: string;
    readonly sgstAmount: string;
    readonly igstRate: string;
    readonly igstAmount: string;
    readonly totalTaxAmount: string;
    readonly lineTotal: string;
}
export interface InvoiceLineItemDto {
    readonly id: string;
    readonly schoolId: string;
    readonly invoiceId: string;
    readonly description: string;
    readonly revenueCategory: RevenueCategory;
    readonly isGovernmentFee: boolean;
    readonly dueBeforeTest: boolean;
    readonly quantity: number;
    readonly unitPrice: string;
    readonly discountAmount: string;
    readonly taxSnapshot: TaxCalculationSnapshotDto;
    readonly lineTotal: string;
    readonly amountAllocated: string;
}
export interface InstalmentScheduleItemDto {
    readonly id: string;
    readonly schoolId: string;
    readonly invoiceId: string;
    readonly sequenceNumber: number;
    readonly label: string;
    readonly amountDue: string;
    readonly amountAllocated: string;
    readonly status: InstalmentStatus;
    readonly dueType: InstalmentDueType;
    readonly dueDate: string | null;
    readonly dueMilestone: InstalmentMilestone | null;
    readonly isDueBeforeTest: boolean;
}
export interface InvoiceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly invoiceNumber: string;
    readonly studentId: string;
    readonly payerGuardianId: string | null;
    readonly sourceType: InvoiceSourceType;
    readonly sourceId: string;
    readonly currency: string;
    readonly subtotalSchoolFees: string;
    readonly totalTaxAmount: string;
    readonly totalGovernmentFees: string;
    readonly grandTotal: string;
    readonly amountPaid: string;
    readonly amountCredited: string;
    readonly balanceDue: string;
    readonly status: InvoiceStatus;
    readonly lineItems: readonly InvoiceLineItemDto[];
    readonly instalments: readonly InstalmentScheduleItemDto[];
    readonly createdAtUtc: string;
    readonly updatedAtUtc: string;
}
export interface PrintableGstInvoiceDto {
    readonly invoiceNumber: string;
    readonly schoolLegalName: string;
    readonly gstin: string | null;
    readonly pan: string | null;
    readonly currency: string;
    readonly sectionASchoolFees: readonly InvoiceLineItemDto[];
    readonly sectionBGovernmentFees: readonly InvoiceLineItemDto[];
    readonly subtotalSchoolFees: string;
    readonly totalTaxAmount: string;
    readonly totalGovernmentFees: string;
    readonly grandTotal: string;
}
export interface PaymentDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly payerGuardianId: string | null;
    readonly amount: string;
    readonly currency: string;
    readonly method: PaymentMethod;
    readonly externalTransactionRef: string | null;
    readonly receivedAtUtc: string;
    readonly status: PaymentStatus;
    readonly reconciledAtUtc: string | null;
    readonly recordedById: string;
}
export interface ReceiptDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly receiptNumber: string;
    readonly paymentId: string;
    readonly issuedAtUtc: string;
    readonly pdfStorageKey: string;
    readonly voidedAtUtc: string | null;
}
export interface CreditNoteDto {
    readonly id: string;
    readonly schoolId: string;
    readonly creditNoteNumber: string;
    readonly invoiceId: string;
    readonly reason: string;
    readonly schoolFeeAdjustment: string;
    readonly govtFeeAdjustment: string;
    readonly totalCredit: string;
    readonly approvedById: string;
    readonly issuedAtUtc: string;
}
export interface GovernmentFeeRemittanceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly invoiceLineItemId: string;
    readonly studentId: string;
    readonly licenceApplicationId: string | null;
    readonly feeLabel: string;
    readonly amountCollected: string;
    readonly amountRemitted: string;
    readonly rtoReceiptRef: string | null;
    readonly remittedAtUtc: string | null;
    readonly status: GovtFeeRemittanceStatus;
}
export interface PayeeReferenceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly payeeType: PayeeType;
    readonly externalEntityId: string;
    readonly displayName: string;
    readonly maskedAccountSummary: string;
}
export interface DisbursementDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly disbursementNumber: string;
    readonly disbursementType: DisbursementType;
    readonly payeeReferenceId: string;
    readonly sourceModule: DisbursementSourceModule;
    readonly sourceBatchId: string | null;
    readonly sourceRecordId: string | null;
    readonly vehicleId: string | null;
    readonly amount: string;
    readonly currency: string;
    readonly paymentMethod: PaymentMethod;
    readonly bankReference: string | null;
    readonly initiatedAtUtc: string | null;
    readonly settledAtUtc: string | null;
    readonly failedAtUtc: string | null;
    readonly failureReason: string | null;
    readonly reversedAtUtc: string | null;
    readonly status: DisbursementStatus;
    readonly approvedById: string | null;
    readonly executedById: string | null;
    readonly createdAtUtc: string;
    readonly updatedAtUtc: string;
}
export interface RevenueBreakdownReportDto {
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly currency: string;
    readonly byCategory: Record<RevenueCategory, string>;
    readonly totalSchoolOperatingRevenue: string;
    readonly totalTaxesCollected: string;
    readonly governmentFeesCollected: string;
    readonly governmentFeesRemitted: string;
    readonly governmentFeesPending: string;
    readonly outgoingDisbursementsByType: Record<DisbursementType, string>;
}
export interface OpeningBalanceMigrationRecordDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly migrationBatchId: string;
    readonly studentId: string;
    readonly legacyRef: string;
    readonly openingReceivableAmount: string;
    readonly openingGovtFeePendingAmount: string;
    readonly openingAdvanceCreditAmount: string;
    readonly asOfDate: string;
    readonly generatedInvoiceId: string | null;
    readonly status: OpeningBalanceStatus;
}
//# sourceMappingURL=phase15-finance.d.ts.map