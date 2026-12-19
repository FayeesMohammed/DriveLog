export var TaxRegime;
(function (TaxRegime) {
    TaxRegime["GST_IN"] = "GST_IN";
    TaxRegime["STANDARD_TAX"] = "STANDARD_TAX";
    TaxRegime["TAX_EXEMPT"] = "TAX_EXEMPT";
})(TaxRegime || (TaxRegime = {}));
export var SupplyType;
(function (SupplyType) {
    SupplyType["INTRA_STATE"] = "INTRA_STATE";
    SupplyType["INTER_STATE"] = "INTER_STATE";
    SupplyType["EXEMPT"] = "EXEMPT";
    SupplyType["PURE_AGENT_GOVT_FEE"] = "PURE_AGENT_GOVT_FEE";
})(SupplyType || (SupplyType = {}));
export var InvoiceSourceType;
(function (InvoiceSourceType) {
    InvoiceSourceType["ENROLLMENT"] = "ENROLLMENT";
    InvoiceSourceType["STANDALONE_PURCHASE"] = "STANDALONE_PURCHASE";
    InvoiceSourceType["TRIAL_LESSON"] = "TRIAL_LESSON";
    InvoiceSourceType["EXTRA_LESSON"] = "EXTRA_LESSON";
    InvoiceSourceType["LICENCE_SERVICE"] = "LICENCE_SERVICE";
    InvoiceSourceType["GOVERNMENT_FEE_ONLY"] = "GOVERNMENT_FEE_ONLY";
    InvoiceSourceType["MIGRATION_OPENING_BALANCE"] = "MIGRATION_OPENING_BALANCE";
})(InvoiceSourceType || (InvoiceSourceType = {}));
export var InvoiceStatus;
(function (InvoiceStatus) {
    InvoiceStatus["DRAFT"] = "DRAFT";
    InvoiceStatus["ISSUED"] = "ISSUED";
    InvoiceStatus["PARTIALLY_PAID"] = "PARTIALLY_PAID";
    InvoiceStatus["PAID"] = "PAID";
    InvoiceStatus["OVERDUE"] = "OVERDUE";
    InvoiceStatus["VOID"] = "VOID";
})(InvoiceStatus || (InvoiceStatus = {}));
export var RevenueCategory;
(function (RevenueCategory) {
    RevenueCategory["COURSE_FEE"] = "COURSE_FEE";
    RevenueCategory["EXTRA_LESSON"] = "EXTRA_LESSON";
    RevenueCategory["LICENCE_SERVICE"] = "LICENCE_SERVICE";
    RevenueCategory["REFRESHER_LESSON"] = "REFRESHER_LESSON";
    RevenueCategory["TRIAL_LESSON"] = "TRIAL_LESSON";
    RevenueCategory["ADD_ON"] = "ADD_ON";
    RevenueCategory["GOVT_FEE"] = "GOVT_FEE";
})(RevenueCategory || (RevenueCategory = {}));
export var InstalmentDueType;
(function (InstalmentDueType) {
    InstalmentDueType["CALENDAR_DATE"] = "CALENDAR_DATE";
    InstalmentDueType["MILESTONE"] = "MILESTONE";
    InstalmentDueType["CALENDAR_OR_MILESTONE_EARLIEST"] = "CALENDAR_OR_MILESTONE_EARLIEST";
})(InstalmentDueType || (InstalmentDueType = {}));
export var InstalmentMilestone;
(function (InstalmentMilestone) {
    InstalmentMilestone["ON_ENROLLMENT"] = "ON_ENROLLMENT";
    InstalmentMilestone["BEFORE_LL_TEST"] = "BEFORE_LL_TEST";
    InstalmentMilestone["BEFORE_DL_TEST"] = "BEFORE_DL_TEST";
    InstalmentMilestone["BEFORE_COURSE_COMPLETION"] = "BEFORE_COURSE_COMPLETION";
    InstalmentMilestone["CUSTOM"] = "CUSTOM";
})(InstalmentMilestone || (InstalmentMilestone = {}));
export var InstalmentStatus;
(function (InstalmentStatus) {
    InstalmentStatus["PENDING"] = "PENDING";
    InstalmentStatus["PARTIALLY_PAID"] = "PARTIALLY_PAID";
    InstalmentStatus["PAID"] = "PAID";
    InstalmentStatus["OVERDUE"] = "OVERDUE";
    InstalmentStatus["WAIVED"] = "WAIVED";
})(InstalmentStatus || (InstalmentStatus = {}));
export var PaymentMethod;
(function (PaymentMethod) {
    PaymentMethod["CASH"] = "CASH";
    PaymentMethod["UPI"] = "UPI";
    PaymentMethod["CARD"] = "CARD";
    PaymentMethod["BANK_TRANSFER"] = "BANK_TRANSFER";
    PaymentMethod["ONLINE_GATEWAY"] = "ONLINE_GATEWAY";
    PaymentMethod["CHEQUE"] = "CHEQUE";
    PaymentMethod["ADJUSTMENT"] = "ADJUSTMENT";
})(PaymentMethod || (PaymentMethod = {}));
export var PaymentStatus;
(function (PaymentStatus) {
    PaymentStatus["RECORDED"] = "RECORDED";
    PaymentStatus["CONFIRMED"] = "CONFIRMED";
    PaymentStatus["FAILED"] = "FAILED";
    PaymentStatus["REVERSED"] = "REVERSED";
})(PaymentStatus || (PaymentStatus = {}));
export var GovtFeeRemittanceStatus;
(function (GovtFeeRemittanceStatus) {
    GovtFeeRemittanceStatus["COLLECTED_PENDING_REMITTANCE"] = "COLLECTED_PENDING_REMITTANCE";
    GovtFeeRemittanceStatus["REMITTED"] = "REMITTED";
    GovtFeeRemittanceStatus["REFUNDED"] = "REFUNDED";
    GovtFeeRemittanceStatus["ADJUSTED"] = "ADJUSTED";
})(GovtFeeRemittanceStatus || (GovtFeeRemittanceStatus = {}));
export var PayeeType;
(function (PayeeType) {
    PayeeType["INSTRUCTOR"] = "INSTRUCTOR";
    PayeeType["STAFF"] = "STAFF";
    PayeeType["RTO_AUTHORITY"] = "RTO_AUTHORITY";
    PayeeType["SUPPLIER"] = "SUPPLIER";
    PayeeType["STUDENT_REFUND"] = "STUDENT_REFUND";
    PayeeType["OTHER"] = "OTHER";
})(PayeeType || (PayeeType = {}));
export var DisbursementType;
(function (DisbursementType) {
    DisbursementType["INSTRUCTOR_PAYOUT"] = "INSTRUCTOR_PAYOUT";
    DisbursementType["STAFF_SALARY"] = "STAFF_SALARY";
    DisbursementType["VEHICLE_FINE"] = "VEHICLE_FINE";
    DisbursementType["VEHICLE_EXPENSE"] = "VEHICLE_EXPENSE";
    DisbursementType["SUPPLIER_PAYMENT"] = "SUPPLIER_PAYMENT";
    DisbursementType["REFUND"] = "REFUND";
})(DisbursementType || (DisbursementType = {}));
export var DisbursementSourceModule;
(function (DisbursementSourceModule) {
    DisbursementSourceModule["PHASE_16_PAYROLL"] = "PHASE_16_PAYROLL";
    DisbursementSourceModule["PHASE_8_VEHICLE_FINE"] = "PHASE_8_VEHICLE_FINE";
    DisbursementSourceModule["PHASE_8_VEHICLE_EXPENSE"] = "PHASE_8_VEHICLE_EXPENSE";
    DisbursementSourceModule["PHASE_15_REFUND"] = "PHASE_15_REFUND";
    DisbursementSourceModule["MANUAL_SUPPLIER"] = "MANUAL_SUPPLIER";
})(DisbursementSourceModule || (DisbursementSourceModule = {}));
export var DisbursementStatus;
(function (DisbursementStatus) {
    DisbursementStatus["DRAFT"] = "DRAFT";
    DisbursementStatus["PENDING_EXECUTION"] = "PENDING_EXECUTION";
    DisbursementStatus["PROCESSING"] = "PROCESSING";
    DisbursementStatus["SETTLED"] = "SETTLED";
    DisbursementStatus["FAILED"] = "FAILED";
    DisbursementStatus["REVERSED"] = "REVERSED";
    DisbursementStatus["CANCELLED"] = "CANCELLED";
})(DisbursementStatus || (DisbursementStatus = {}));
export var OpeningBalanceStatus;
(function (OpeningBalanceStatus) {
    OpeningBalanceStatus["PREVIEW"] = "PREVIEW";
    OpeningBalanceStatus["IMPORTED"] = "IMPORTED";
    OpeningBalanceStatus["REVERSED"] = "REVERSED";
})(OpeningBalanceStatus || (OpeningBalanceStatus = {}));
//# sourceMappingURL=phase15-finance.js.map