export const SCHOOL_SETTINGS_TABS = [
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
export function buildSettingsConfirmationBanners(resolvedSettings, licenceRules) {
    const banners = [];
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
//# sourceMappingURL=settings-console.js.map