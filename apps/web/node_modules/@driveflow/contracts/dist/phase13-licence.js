export var LicenceApplicationType;
(function (LicenceApplicationType) {
    LicenceApplicationType["LEARNER_LICENCE"] = "LEARNER_LICENCE";
    LicenceApplicationType["DRIVING_LICENCE"] = "DRIVING_LICENCE";
})(LicenceApplicationType || (LicenceApplicationType = {}));
export var LicenceApplicationSource;
(function (LicenceApplicationSource) {
    LicenceApplicationSource["INTERNAL_WORKFLOW"] = "INTERNAL_WORKFLOW";
    LicenceApplicationSource["ONBOARDED_EXISTING_LL"] = "ONBOARDED_EXISTING_LL";
    LicenceApplicationSource["MIGRATION"] = "MIGRATION";
})(LicenceApplicationSource || (LicenceApplicationSource = {}));
export var LicenceApplicationStatus;
(function (LicenceApplicationStatus) {
    LicenceApplicationStatus["DRAFT"] = "DRAFT";
    LicenceApplicationStatus["WAITING_LL_PERIOD"] = "WAITING_LL_PERIOD";
    LicenceApplicationStatus["DOCS_COLLECTED"] = "DOCS_COLLECTED";
    LicenceApplicationStatus["DOCS_VERIFIED"] = "DOCS_VERIFIED";
    LicenceApplicationStatus["READY_TO_SUBMIT"] = "READY_TO_SUBMIT";
    LicenceApplicationStatus["SUBMITTED_TO_RTO"] = "SUBMITTED_TO_RTO";
    LicenceApplicationStatus["CORRECTION_REQUIRED"] = "CORRECTION_REQUIRED";
    LicenceApplicationStatus["TEST_READY"] = "TEST_READY";
    LicenceApplicationStatus["TEST_SCHEDULED"] = "TEST_SCHEDULED";
    LicenceApplicationStatus["TEST_PASSED"] = "TEST_PASSED";
    LicenceApplicationStatus["LL_ISSUED"] = "LL_ISSUED";
    LicenceApplicationStatus["DL_ISSUED"] = "DL_ISSUED";
    LicenceApplicationStatus["EXPIRED"] = "EXPIRED";
    LicenceApplicationStatus["WITHDRAWN"] = "WITHDRAWN";
    LicenceApplicationStatus["REJECTED"] = "REJECTED";
})(LicenceApplicationStatus || (LicenceApplicationStatus = {}));
export var LLValidityStatus;
(function (LLValidityStatus) {
    LLValidityStatus["NOT_YET_VALID"] = "NOT_YET_VALID";
    LLValidityStatus["ACTIVE"] = "ACTIVE";
    LLValidityStatus["EXPIRING_SOON"] = "EXPIRING_SOON";
    LLValidityStatus["EXPIRING_TODAY"] = "EXPIRING_TODAY";
    LLValidityStatus["EXPIRED"] = "EXPIRED";
    LLValidityStatus["DATE_REQUIRES_VERIFICATION"] = "DATE_REQUIRES_VERIFICATION";
})(LLValidityStatus || (LLValidityStatus = {}));
export var DlWaitStatus;
(function (DlWaitStatus) {
    DlWaitStatus["WAITING"] = "WAITING";
    DlWaitStatus["ELIGIBLE_SOON"] = "ELIGIBLE_SOON";
    DlWaitStatus["ELIGIBLE"] = "ELIGIBLE";
    DlWaitStatus["EXPIRED_BEFORE_DL"] = "EXPIRED_BEFORE_DL";
    DlWaitStatus["DATE_REQUIRES_VERIFICATION"] = "DATE_REQUIRES_VERIFICATION";
})(DlWaitStatus || (DlWaitStatus = {}));
export var DocumentRequirementStatus;
(function (DocumentRequirementStatus) {
    DocumentRequirementStatus["MISSING"] = "MISSING";
    DocumentRequirementStatus["UPLOADED_PENDING_VERIFICATION"] = "UPLOADED_PENDING_VERIFICATION";
    DocumentRequirementStatus["VERIFIED"] = "VERIFIED";
    DocumentRequirementStatus["REJECTED"] = "REJECTED";
    DocumentRequirementStatus["WAIVED"] = "WAIVED";
})(DocumentRequirementStatus || (DocumentRequirementStatus = {}));
//# sourceMappingURL=phase13-licence.js.map