import { IAuditLogService, IOutboxService, LicenceRuleVersionDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class LicenceRulesService {
    private readonly authz;
    private readonly auditLog;
    private readonly outbox;
    private readonly templates;
    private readonly versions;
    constructor(authz: AuthorizationService, auditLog: IAuditLogService, outbox: IOutboxService);
    publishRuleVersion(ctx: SchoolOperationContext, input: {
        jurisdictionCode: string;
        jurisdictionName: string;
        licenceCategoryCode: string;
        minAgeYears: number;
        llValidityDays?: number;
        dlWaitAfterLlDays?: number;
        dlTestWaitAfterFailDays?: number;
        maxRetestAttempts?: number | null;
        expiryReminderLeadDays?: readonly number[];
        waitPeriodEndNotifyDays?: readonly number[];
        requiredDocuments: {
            LL: readonly string[];
            DL: readonly string[];
        };
        effectiveFrom: string;
        effectiveTo?: string | null;
        isStarterDefault?: boolean;
    }): Promise<LicenceRuleVersionDto>;
    confirmStarterDefaultRule(ctx: SchoolOperationContext, templateId: string, version: number): Promise<LicenceRuleVersionDto>;
    markReferenced(schoolId: string, templateId: string, version: number): void;
    getLatestVersion(schoolId: string, templateId: string): LicenceRuleVersionDto | null;
    listVersions(schoolId: string, templateId: string): readonly LicenceRuleVersionDto[];
    getVersionById(schoolId: string, versionId: string): LicenceRuleVersionDto | null;
}
//# sourceMappingURL=licence-rules.service.d.ts.map