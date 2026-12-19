import { LicenceRuleVersionDto, ResolvedSetting } from '@driveflow/contracts';
export type SchoolSettingsTabId = 'GENERAL_AND_SHIFTS' | 'SCHEDULING_AND_FEES' | 'VERIFICATION_AND_FLEET' | 'LICENCE_RULES' | 'OUTCOME_MATRIX' | 'POST_PASS_AND_NOTIFICATIONS' | 'BRANCH_OVERRIDES';
export interface SettingsTabDescriptor {
    readonly id: SchoolSettingsTabId;
    readonly label: string;
    readonly settingKeys: readonly string[];
}
export declare const SCHOOL_SETTINGS_TABS: readonly SettingsTabDescriptor[];
export interface ConfirmationWarningBanner {
    readonly source: 'SETTING' | 'LICENCE_RULE';
    readonly keyOrTemplateId: string;
    readonly message: string;
}
export declare function buildSettingsConfirmationBanners(resolvedSettings: readonly ResolvedSetting[], licenceRules: readonly LicenceRuleVersionDto[]): ConfirmationWarningBanner[];
//# sourceMappingURL=settings-console.d.ts.map