export type ResolvedSettingScope = 'BRANCH' | 'SCHOOL' | 'STARTER_DEFAULT';

export enum DepositMode {
  NONE = 'NONE',
  PERCENTAGE = 'PERCENTAGE',
  FIXED_AMOUNT = 'FIXED_AMOUNT',
}

export enum BalanceDueMilestone {
  NONE = 'NONE',
  BEFORE_FIRST_LESSON = 'BEFORE_FIRST_LESSON',
  BEFORE_DL_TEST = 'BEFORE_DL_TEST',
  FIXED_DAYS_AFTER_JOINING = 'FIXED_DAYS_AFTER_JOINING',
}

export enum PaymentGateMode {
  NONE = 'NONE',
  WARN = 'WARN',
  BLOCK = 'BLOCK',
}

export enum PinVerificationMode {
  DISABLED = 'DISABLED',
  OPTIONAL = 'OPTIONAL',
  REQUIRED = 'REQUIRED',
}

export enum PinVerificationStage {
  PICKUP_ONLY = 'PICKUP_ONLY',
  PICKUP_AND_DROPOFF = 'PICKUP_AND_DROPOFF',
}

export enum VehicleDocEnforcementMode {
  DISABLED = 'DISABLED',
  WARN = 'WARN',
  BLOCK = 'BLOCK',
}

export enum PostPassTrigger {
  DISABLED = 'DISABLED',
  ON_INTERNAL_ASSESSMENT_PASS = 'ON_INTERNAL_ASSESSMENT_PASS',
  ON_OFFICIAL_LL_PASS = 'ON_OFFICIAL_LL_PASS',
  ON_OFFICIAL_DL_PASS = 'ON_OFFICIAL_DL_PASS',
}

export enum CommunicationChannel {
  IN_APP = 'IN_APP',
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  WHATSAPP = 'WHATSAPP',
}

export enum SessionOutcomeCode {
  COMPLETED = 'COMPLETED',
  PARTIAL = 'PARTIAL',
  INTERRUPTED = 'INTERRUPTED',
  NO_SHOW = 'NO_SHOW',
  CANCELLED_ON_TIME = 'CANCELLED_ON_TIME',
  CANCELLED_LATE = 'CANCELLED_LATE',
}

export enum EntitlementTreatment {
  CONSUME_FULL = 'CONSUME_FULL',
  CONSUME_HALF = 'CONSUME_HALF',
  RELEASE = 'RELEASE',
  ADMIN_REVIEW = 'ADMIN_REVIEW',
}

export enum BillingTreatment {
  STANDARD = 'STANDARD',
  PRORATED = 'PRORATED',
  NO_EXTRA_CHARGE = 'NO_EXTRA_CHARGE',
  FULL_CHARGE = 'FULL_CHARGE',
  PARTIAL_CHARGE = 'PARTIAL_CHARGE',
}

export enum InstructorPayEligibility {
  YES = 'YES',
  NO = 'NO',
  FULL = 'FULL',
  PRORATED = 'PRORATED',
  PARTIAL = 'PARTIAL',
  NONE = 'NONE',
}

export interface SettingDefinition<T = unknown> {
  readonly key: string;
  readonly category:
    | 'SCHEDULE'
    | 'BOOKING'
    | 'FEE_POLICY'
    | 'VERIFICATION_FLEET'
    | 'POST_PASS'
    | 'COMMUNICATION';
  readonly allowBranchOverride: boolean;
  readonly starterDefault: T;
  readonly isStarterDefaultLegalConfirm: boolean;
}

export interface ResolvedSetting<T = unknown> {
  readonly key: string;
  readonly value: T;
  readonly scope: ResolvedSettingScope;
  readonly version: number;
  readonly updatedAt: string;
  readonly isStarterDefault: boolean;
  readonly confirmBeforeGoingLive: boolean;
}

export const PHASE3_SETTING_DEFINITIONS: readonly SettingDefinition[] = [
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

export const SETTING_DEF_BY_KEY = new Map<string, SettingDefinition>(
  PHASE3_SETTING_DEFINITIONS.map((d) => [d.key, d]),
);

export interface OperatingShiftDto {
  readonly id: string;
  readonly schoolId: string;
  readonly branchId: string | null;
  readonly name: string;
  readonly startTime: string;
  readonly endTime: string;
  readonly isBreak: boolean;
}

export interface SchoolHolidayDto {
  readonly id: string;
  readonly schoolId: string;
  readonly branchId: string | null;
  readonly date: string;
  readonly label: string;
  readonly isSpecialWorkingDay: boolean;
  readonly customShifts: Array<{ name: string; startTime: string; endTime: string }> | null;
}

export interface OutcomeMatrixRuleDto {
  readonly outcomeCode: SessionOutcomeCode;
  readonly entitlementTreatment: EntitlementTreatment;
  readonly billingTreatment: BillingTreatment;
  readonly instructorPayEligible: InstructorPayEligibility;
}

export interface SessionOutcomeMatrixVersionDto {
  readonly id: string;
  readonly schoolId: string;
  readonly version: number;
  readonly isReferenced: boolean;
  readonly rules: readonly OutcomeMatrixRuleDto[];
  readonly createdBy: string;
  readonly createdAt: string;
}

export interface LicenceRuleVersionDto {
  readonly id: string;
  readonly templateId: string;
  readonly schoolId: string;
  readonly jurisdictionCode: string;
  readonly jurisdictionName: string;
  readonly licenceCategoryCode: string;
  readonly minAgeYears: number;
  readonly llValidityDays: number;
  readonly dlWaitAfterLlDays: number;
  readonly dlTestWaitAfterFailDays: number;
  readonly maxRetestAttempts: number | null;
  readonly expiryReminderLeadDays: readonly number[];
  readonly waitPeriodEndNotifyDays: readonly number[];
  readonly requiredDocuments: {
    readonly LL: readonly string[];
    readonly DL: readonly string[];
  };
  readonly effectiveFrom: string;
  readonly effectiveTo: string | null;
  readonly version: number;
  readonly isStarterDefault: boolean;
  readonly isReferenced: boolean;
  readonly confirmedBy: string | null;
  readonly confirmedAt: string | null;
}
