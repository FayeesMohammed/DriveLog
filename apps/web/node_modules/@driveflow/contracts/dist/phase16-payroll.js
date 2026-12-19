export var PayrollBatchType;
(function (PayrollBatchType) {
    PayrollBatchType["INSTRUCTOR_PAYOUT"] = "INSTRUCTOR_PAYOUT";
    PayrollBatchType["STAFF_SALARY"] = "STAFF_SALARY";
    PayrollBatchType["MIXED"] = "MIXED";
})(PayrollBatchType || (PayrollBatchType = {}));
export var PayrollBatchStatus;
(function (PayrollBatchStatus) {
    PayrollBatchStatus["DRAFT"] = "DRAFT";
    PayrollBatchStatus["CALCULATED"] = "CALCULATED";
    PayrollBatchStatus["UNDER_REVIEW"] = "UNDER_REVIEW";
    PayrollBatchStatus["APPROVED"] = "APPROVED";
    PayrollBatchStatus["SENT_TO_DISBURSEMENT"] = "SENT_TO_DISBURSEMENT";
    PayrollBatchStatus["PARTIALLY_SETTLED"] = "PARTIALLY_SETTLED";
    PayrollBatchStatus["SETTLED"] = "SETTLED";
    PayrollBatchStatus["FAILED_ACTION_REQUIRED"] = "FAILED_ACTION_REQUIRED";
    PayrollBatchStatus["CLOSED"] = "CLOSED";
})(PayrollBatchStatus || (PayrollBatchStatus = {}));
export var PayrollPayeeType;
(function (PayrollPayeeType) {
    PayrollPayeeType["INSTRUCTOR"] = "INSTRUCTOR";
    PayrollPayeeType["STAFF"] = "STAFF";
})(PayrollPayeeType || (PayrollPayeeType = {}));
export var PayrollEntryDisbursementStatus;
(function (PayrollEntryDisbursementStatus) {
    PayrollEntryDisbursementStatus["NOT_SENT"] = "NOT_SENT";
    PayrollEntryDisbursementStatus["PENDING_EXECUTION"] = "PENDING_EXECUTION";
    PayrollEntryDisbursementStatus["PROCESSING"] = "PROCESSING";
    PayrollEntryDisbursementStatus["SETTLED"] = "SETTLED";
    PayrollEntryDisbursementStatus["FAILED"] = "FAILED";
    PayrollEntryDisbursementStatus["REVERSED"] = "REVERSED";
})(PayrollEntryDisbursementStatus || (PayrollEntryDisbursementStatus = {}));
export var PayrollLineType;
(function (PayrollLineType) {
    PayrollLineType["WORK_UNIT"] = "WORK_UNIT";
    PayrollLineType["FIXED_SALARY_BASE"] = "FIXED_SALARY_BASE";
    PayrollLineType["BONUS_OR_ALLOWANCE"] = "BONUS_OR_ALLOWANCE";
    PayrollLineType["RETRO_ADJUSTMENT"] = "RETRO_ADJUSTMENT";
    PayrollLineType["APPROVED_DEDUCTION"] = "APPROVED_DEDUCTION";
})(PayrollLineType || (PayrollLineType = {}));
export var DeductionProposalSourceType;
(function (DeductionProposalSourceType) {
    DeductionProposalSourceType["VEHICLE_FINE"] = "VEHICLE_FINE";
    DeductionProposalSourceType["VEHICLE_EXPENSE"] = "VEHICLE_EXPENSE";
    DeductionProposalSourceType["ADVANCE_RECOVERY"] = "ADVANCE_RECOVERY";
    DeductionProposalSourceType["OTHER"] = "OTHER";
})(DeductionProposalSourceType || (DeductionProposalSourceType = {}));
export var DeductionProposalStatus;
(function (DeductionProposalStatus) {
    DeductionProposalStatus["PENDING_REVIEW"] = "PENDING_REVIEW";
    DeductionProposalStatus["APPROVED"] = "APPROVED";
    DeductionProposalStatus["REJECTED"] = "REJECTED";
    DeductionProposalStatus["APPLIED"] = "APPLIED";
    DeductionProposalStatus["REVERSED"] = "REVERSED";
})(DeductionProposalStatus || (DeductionProposalStatus = {}));
//# sourceMappingURL=phase16-payroll.js.map