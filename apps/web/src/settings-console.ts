import { LicenceRuleVersionDto, ResolvedSetting } from '@driveflow/contracts';

export type SchoolSettingsTabId =
  | 'GENERAL_AND_SHIFTS'
  | 'SCHEDULING_AND_FEES'
  | 'VERIFICATION_AND_FLEET'
  | 'LICENCE_RULES'
  | 'OUTCOME_MATRIX'
  | 'POST_PASS_AND_NOTIFICATIONS'
  | 'BRANCH_OVERRIDES';

export interface SettingsTabDescriptor {
  readonly id: SchoolSettingsTabId;
  readonly label: string;
  readonly settingKeys: readonly string[];
}

export const SCHOOL_SETTINGS_TABS: readonly SettingsTabDescriptor[] = [
  {
    id: 'GENERAL_AND_SHIFTS',
    label: 'General & Shifts',
    settingKeys: [
      'schoolTimezone',
      'operatingDays',
      'operatingShifts',
      'shiftBreakWindows',
      'holidayDates',
      'specialWorkingDays',
    ],
  },
  {
    id: 'SCHEDULING_AND_FEES',
    label: 'Scheduling & Fees',
    settingKeys: [
      'defaultSlotIntervalMinutes',
      'minBookingNoticeMinutes',
      'maxAdvanceBookingDays',
      'cancellationCutoffMinutes',
      'rescheduleCutoffMinutes',
      'waitlistOfferWindowMinutes',
      'lessonReminderLeadHours',
      'defaultPickupBufferMinutes',
      'defaultCurrency',
      'defaultTrialLessonFee',
      'defaultExtraLessonFee',
      'defaultDepositMode',
      'defaultDepositValue',
      'defaultBalanceDueMilestone',
      'paymentGateMode',
    ],
  },
  {
    id: 'VERIFICATION_AND_FLEET',
    label: 'Verification & Fleet Enforcement',
    settingKeys: [
      'pinVerificationMode',
      'pinVerificationStage',
      'vehicleDocEnforcementMode',
      'vehicleDocExpiryWarningDays',
    ],
  },
  {
    id: 'LICENCE_RULES',
    label: 'Licence Rules & Confirmation Warnings',
    settingKeys: [],
  },
  {
    id: 'OUTCOME_MATRIX',
    label: 'Session Outcome Matrix',
    settingKeys: [],
  },
  {
    id: 'POST_PASS_AND_NOTIFICATIONS',
    label: 'Post-Pass & Notifications',
    settingKeys: [
      'postPassTrigger',
      'reviewRequestUrl',
      'offerNextCourseOnPass',
      'enabledCommunicationChannels',
      'mandatoryOperationalNotifications',
    ],
  },
  {
    id: 'BRANCH_OVERRIDES',
    label: 'Branch Overrides',
    settingKeys: [],
  },
];

export interface ConfirmationWarningBanner {
  readonly source: 'SETTING' | 'LICENCE_RULE';
  readonly keyOrTemplateId: string;
  readonly message: string;
}

export function buildSettingsConfirmationBanners(
  resolvedSettings: readonly ResolvedSetting[],
  licenceRules: readonly LicenceRuleVersionDto[],
): ConfirmationWarningBanner[] {
  const banners: ConfirmationWarningBanner[] = [];
  for (const s of resolvedSettings) {
    if (s.confirmBeforeGoingLive) {
      banners.push({
        source: 'SETTING',
        keyOrTemplateId: s.key,
        message: `Starter default active for '${s.key}' — Confirm before going live.`,
      });
    }
  }
  for (const r of licenceRules) {
    if (r.isStarterDefault && !r.confirmedAt) {
      banners.push({
        source: 'LICENCE_RULE',
        keyOrTemplateId: `${r.templateId}:v${r.version}`,
        message: `Starter default licence rule (${r.jurisdictionName} / ${r.licenceCategoryCode}) — Confirm before going live.`,
      });
    }
  }
  return banners;
}
