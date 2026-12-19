import { IAuditLogService, IOutboxService, LLValidityRecordDto, LicenceApplicationDto, LicenceApplicationSource, LicenceApplicationStatus, LicenceApplicationType, LicencePipelineSummaryDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { LicenceRulesService } from '../phase3-settings/licence-rules.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
export declare class LicenceApplicationError extends Error {
    constructor(message: string);
}
export declare function getTodayIsoInTimezone(timeZone: string, nowUtc?: Date): string;
export declare function addDaysToIsoDate(isoDate: string, days: number): string;
export declare function diffIsoDays(targetIso: string, baseIso: string): number;
export declare class LicenceApplicationService {
    private readonly authz;
    private readonly settings;
    private readonly licenceRules;
    private readonly auditLog;
    private readonly outbox;
    private readonly applications;
    private readonly llRecords;
    private readonly reminderLog;
    constructor(authz: AuthorizationService, settings: SchoolSettingsService, licenceRules: LicenceRulesService, auditLog: IAuditLogService, outbox: IOutboxService);
    private getRuleVersionOrThrow;
    private computeLlValidityFields;
    /**
     * Direct onboarding for students arriving with existingLicenceStatus = HAS_LL
     * (no fake LEARNER_LICENCE application created).
     */
    onboardExistingLlValidity(ctx: SchoolOperationContext, params: {
        branchId: string;
        studentId: string;
        vehicleCategories: readonly string[];
        ruleTemplateId: string;
        ruleVersionNumber: number;
        llNumber?: string | null;
        llDocumentId?: string | null;
        issueDate?: string | null;
        validFrom?: string | null;
        validUntil?: string | null;
        nowUtc?: Date;
    }): Promise<LLValidityRecordDto>;
    createApplication(ctx: SchoolOperationContext, params: {
        branchId: string;
        studentId: string;
        enrollmentId?: string | null;
        requiresLicenceTrack: boolean;
        applicationType: LicenceApplicationType;
        vehicleCategory: string;
        ruleTemplateId: string;
        ruleVersionNumber: number;
        prerequisiteLlRecordId?: string | null;
        source?: LicenceApplicationSource;
    }): Promise<LicenceApplicationDto>;
    linkVerifiedDocument(ctx: SchoolOperationContext, applicationId: string, requiredDocumentCode: string, studentDocumentId: string): Promise<LicenceApplicationDto>;
    transitionStatus(ctx: SchoolOperationContext, params: {
        applicationId: string;
        toStatus: LicenceApplicationStatus;
        reason?: string | null;
        overrideWaitPeriod?: boolean;
        nowUtc?: Date;
    }): Promise<LicenceApplicationDto>;
    /**
     * Idempotent reminder dispatcher for LL expiry (30/15/7/1/0) and DL wait period (3/0).
     */
    dispatchScheduledReminders(ctx: SchoolOperationContext, ruleTemplateId: string, ruleVersionNumber: number, nowUtc?: Date): Promise<number>;
    getPipeline(ctx: SchoolOperationContext, applicationType: LicenceApplicationType, branchId?: string | null): Promise<LicencePipelineSummaryDto>;
    getApplicationById(schoolId: string, applicationId: string): LicenceApplicationDto | null;
    getLlValidityRecordById(schoolId: string, recordId: string): LLValidityRecordDto | null;
    listLlValidityRecords(schoolId: string, branchId?: string | null): LLValidityRecordDto[];
}
//# sourceMappingURL=licence-application.service.d.ts.map