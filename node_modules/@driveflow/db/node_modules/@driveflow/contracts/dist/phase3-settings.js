export var DepositMode;
(function (DepositMode) {
    DepositMode["NONE"] = "NONE";
    DepositMode["PERCENTAGE"] = "PERCENTAGE";
    DepositMode["FIXED_AMOUNT"] = "FIXED_AMOUNT";
})(DepositMode || (DepositMode = {}));
export var BalanceDueMilestone;
(function (BalanceDueMilestone) {
    BalanceDueMilestone["NONE"] = "NONE";
    BalanceDueMilestone["BEFORE_FIRST_LESSON"] = "BEFORE_FIRST_LESSON";
    BalanceDueMilestone["BEFORE_DL_TEST"] = "BEFORE_DL_TEST";
    BalanceDueMilestone["FIXED_DAYS_AFTER_JOINING"] = "FIXED_DAYS_AFTER_JOINING";
})(BalanceDueMilestone || (BalanceDueMilestone = {}));
export var PaymentGateMode;
(function (PaymentGateMode) {
    PaymentGateMode["NONE"] = "NONE";
    PaymentGateMode["WARN"] = "WARN";
    PaymentGateMode["BLOCK"] = "BLOCK";
})(PaymentGateMode || (PaymentGateMode = {}));
export var PinVerificationMode;
(function (PinVerificationMode) {
    PinVerificationMode["DISABLED"] = "DISABLED";
    PinVerificationMode["OPTIONAL"] = "OPTIONAL";
    PinVerificationMode["REQUIRED"] = "REQUIRED";
})(PinVerificationMode || (PinVerificationMode = {}));
export var PinVerificationStage;
(function (PinVerificationStage) {
    PinVerificationStage["PICKUP_ONLY"] = "PICKUP_ONLY";
    PinVerificationStage["PICKUP_AND_DROPOFF"] = "PICKUP_AND_DROPOFF";
})(PinVerificationStage || (PinVerificationStage = {}));
export var VehicleDocEnforcementMode;
(function (VehicleDocEnforcementMode) {
    VehicleDocEnforcementMode["DISABLED"] = "DISABLED";
    VehicleDocEnforcementMode["WARN"] = "WARN";
    VehicleDocEnforcementMode["BLOCK"] = "BLOCK";
})(VehicleDocEnforcementMode || (VehicleDocEnforcementMode = {}));
export var PostPassTrigger;
(function (PostPassTrigger) {
    PostPassTrigger["DISABLED"] = "DISABLED";
    PostPassTrigger["ON_INTERNAL_ASSESSMENT_PASS"] = "ON_INTERNAL_ASSESSMENT_PASS";
    PostPassTrigger["ON_OFFICIAL_LL_PASS"] = "ON_OFFICIAL_LL_PASS";
    PostPassTrigger["ON_OFFICIAL_DL_PASS"] = "ON_OFFICIAL_DL_PASS";
})(PostPassTrigger || (PostPassTrigger = {}));
export var CommunicationChannel;
(function (CommunicationChannel) {
    CommunicationChannel["IN_APP"] = "IN_APP";
    CommunicationChannel["EMAIL"] = "EMAIL";
    CommunicationChannel["SMS"] = "SMS";
    CommunicationChannel["WHATSAPP"] = "WHATSAPP";
})(CommunicationChannel || (CommunicationChannel = {}));
export var SessionOutcomeCode;
(function (SessionOutcomeCode) {
    SessionOutcomeCode["COMPLETED"] = "COMPLETED";
    SessionOutcomeCode["PARTIAL"] = "PARTIAL";
    SessionOutcomeCode["INTERRUPTED"] = "INTERRUPTED";
    SessionOutcomeCode["NO_SHOW"] = "NO_SHOW";
    SessionOutcomeCode["CANCELLED_ON_TIME"] = "CANCELLED_ON_TIME";
    SessionOutcomeCode["CANCELLED_LATE"] = "CANCELLED_LATE";
})(SessionOutcomeCode || (SessionOutcomeCode = {}));
export var EntitlementTreatment;
(function (EntitlementTreatment) {
    EntitlementTreatment["CONSUME_FULL"] = "CONSUME_FULL";
    EntitlementTreatment["CONSUME_HALF"] = "CONSUME_HALF";
    EntitlementTreatment["RELEASE"] = "RELEASE";
    EntitlementTreatment["ADMIN_REVIEW"] = "ADMIN_REVIEW";
})(EntitlementTreatment || (EntitlementTreatment = {}));
export var BillingTreatment;
(function (BillingTreatment) {
    BillingTreatment["STANDARD"] = "STANDARD";
    BillingTreatment["PRORATED"] = "PRORATED";
    BillingTreatment["NO_EXTRA_CHARGE"] = "NO_EXTRA_CHARGE";
    BillingTreatment["FULL_CHARGE"] = "FULL_CHARGE";
    BillingTreatment["PARTIAL_CHARGE"] = "PARTIAL_CHARGE";
})(BillingTreatment || (BillingTreatment = {}));
export var InstructorPayEligibility;
(function (InstructorPayEligibility) {
    InstructorPayEligibility["YES"] = "YES";
    InstructorPayEligibility["NO"] = "NO";
    InstructorPayEligibility["FULL"] = "FULL";
    InstructorPayEligibility["PRORATED"] = "PRORATED";
    InstructorPayEligibility["PARTIAL"] = "PARTIAL";
    InstructorPayEligibility["NONE"] = "NONE";
})(InstructorPayEligibility || (InstructorPayEligibility = {}));
export const PHASE3_SETTING_DEFINITIONS = [
    // A. Operating Schedule, Multi-Shift & Timezone
    { key: 'schoolTimezone', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: 'UTC', isStarterDefaultLegalConfirm: true },
    { key: 'operatingDays', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], isStarterDefaultLegalConfirm: false },
    { key: 'operatingShifts', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: [{ name: 'Morning', start: '06:00', end: '12:00' }, { name: 'Evening', start: '15:00', end: '20:00' }], isStarterDefaultLegalConfirm: false },
    { key: 'shiftBreakWindows', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: [{ start: '12:00', end: '15:00', label: 'Midday Break' }], isStarterDefaultLegalConfirm: false },
    { key: 'holidayDates', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: [], isStarterDefaultLegalConfirm: false },
    { key: 'specialWorkingDays', category: 'SCHEDULE', allowBranchOverride: true, starterDefault: [], isStarterDefaultLegalConfirm: false },
    // B. Scheduling, Cancellation, Waitlist & Reminders
    { key: 'defaultSlotIntervalMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: 30, isStarterDefaultLegalConfirm: false },
    { key: 'minBookingNoticeMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: 60, isStarterDefaultLegalConfirm: false },
    { key: 'maxAdvanceBookingDays', category: 'BOOKING', allowBranchOverride: true, starterDefault: 30, isStarterDefaultLegalConfirm: false },
    { key: 'cancellationCutoffMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: 180, isStarterDefaultLegalConfirm: false },
    { key: 'rescheduleCutoffMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: null, isStarterDefaultLegalConfirm: false },
    { key: 'waitlistOfferWindowMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: 30, isStarterDefaultLegalConfirm: false },
    { key: 'lessonReminderLeadHours', category: 'BOOKING', allowBranchOverride: true, starterDefault: [24], isStarterDefaultLegalConfirm: false },
    { key: 'defaultPickupBufferMinutes', category: 'BOOKING', allowBranchOverride: true, starterDefault: 15, isStarterDefaultLegalConfirm: false },
    // C. Default Fee & Payment Policy Keys
    { key: 'defaultCurrency', category: 'FEE_POLICY', allowBranchOverride: false, starterDefault: 'USD', isStarterDefaultLegalConfirm: true },
    { key: 'defaultTrialLessonFee', category: 'FEE_POLICY', allowBranchOverride: true, starterDefault: 0, isStarterDefaultLegalConfirm: false },
    { key: 'defaultExtraLessonFee', category: 'FEE_POLICY', allowBranchOverride: true, starterDefault: 450.0, isStarterDefaultLegalConfirm: false },
    { key: 'defaultDepositMode', category: 'FEE_POLICY', allowBranchOverride: false, starterDefault: DepositMode.NONE, isStarterDefaultLegalConfirm: false },
    { key: 'defaultDepositValue', category: 'FEE_POLICY', allowBranchOverride: false, starterDefault: 0, isStarterDefaultLegalConfirm: false },
    { key: 'defaultBalanceDueMilestone', category: 'FEE_POLICY', allowBranchOverride: false, starterDefault: BalanceDueMilestone.NONE, isStarterDefaultLegalConfirm: false },
    { key: 'paymentGateMode', category: 'FEE_POLICY', allowBranchOverride: false, starterDefault: PaymentGateMode.WARN, isStarterDefaultLegalConfirm: false },
    // D. Attendance Verification (PIN) & Vehicle Document Enforcement
    { key: 'pinVerificationMode', category: 'VERIFICATION_FLEET', allowBranchOverride: true, starterDefault: PinVerificationMode.OPTIONAL, isStarterDefaultLegalConfirm: false },
    { key: 'pinVerificationStage', category: 'VERIFICATION_FLEET', allowBranchOverride: true, starterDefault: PinVerificationStage.PICKUP_ONLY, isStarterDefaultLegalConfirm: false },
    { key: 'vehicleDocEnforcementMode', category: 'VERIFICATION_FLEET', allowBranchOverride: true, starterDefault: VehicleDocEnforcementMode.WARN, isStarterDefaultLegalConfirm: true },
    { key: 'vehicleDocExpiryWarningDays', category: 'VERIFICATION_FLEET', allowBranchOverride: false, starterDefault: [30, 15, 7, 1], isStarterDefaultLegalConfirm: false },
    // E. Canonical Post-Pass Configuration (EXACT keys across Phases 3, 11, 14, 17, 21)
    { key: 'postPassTrigger', category: 'POST_PASS', allowBranchOverride: false, starterDefault: PostPassTrigger.DISABLED, isStarterDefaultLegalConfirm: false },
    { key: 'reviewRequestUrl', category: 'POST_PASS', allowBranchOverride: false, starterDefault: null, isStarterDefaultLegalConfirm: false },
    { key: 'offerNextCourseOnPass', category: 'POST_PASS', allowBranchOverride: false, starterDefault: true, isStarterDefaultLegalConfirm: false },
    // F. Communication Preferences
    { key: 'enabledCommunicationChannels', category: 'COMMUNICATION', allowBranchOverride: false, starterDefault: [CommunicationChannel.IN_APP, CommunicationChannel.EMAIL], isStarterDefaultLegalConfirm: false },
    { key: 'mandatoryOperationalNotifications', category: 'COMMUNICATION', allowBranchOverride: false, starterDefault: ['BREAKDOWN', 'SOS_ALERT', 'BOOKING_CANCELLATION', 'LL_EXPIRY_ALERT'], isStarterDefaultLegalConfirm: false },
];
export const SETTING_DEF_BY_KEY = new Map(PHASE3_SETTING_DEFINITIONS.map((d) => [d.key, d]));
//# sourceMappingURL=phase3-settings.js.map