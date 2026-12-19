import { IAuditLogService, IOutboxService, InstructorPayoutAgreementVersionDto, InstructorPayoutRateRuleDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SeparationOfDutiesService } from '../separation-of-duties/sod.service.js';
export declare class PayoutAgreementService {
    private readonly authz;
    private readonly sod;
    private readonly auditLog;
    private readonly outbox;
    private readonly agreements;
    private readonly versions;
    constructor(authz: AuthorizationService, sod: SeparationOfDutiesService, auditLog: IAuditLogService, outbox: IOutboxService);
    publishAgreementVersion(ctx: SchoolOperationContext, params: {
        instructorId: string;
        effectiveFrom: string;
        effectiveTo?: string | null;
        rateRules: readonly InstructorPayoutRateRuleDto[];
    }): Promise<InstructorPayoutAgreementVersionDto>;
    approveAgreementVersion(ctx: SchoolOperationContext, agreementId: string, versionNumber: number, concernedInstructorUserId: string): Promise<InstructorPayoutAgreementVersionDto>;
    getActiveVersionForInstructor(schoolId: string, instructorId: string): InstructorPayoutAgreementVersionDto | null;
    getVersionForInstructorOnDate(schoolId: string, instructorId: string, workDateIso: string): InstructorPayoutAgreementVersionDto | null;
}
//# sourceMappingURL=payout-agreement.service.d.ts.map