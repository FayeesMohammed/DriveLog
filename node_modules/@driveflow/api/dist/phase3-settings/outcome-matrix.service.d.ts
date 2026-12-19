import { IAuditLogService, IOutboxService, OutcomeMatrixRuleDto, SchoolOperationContext, SessionOutcomeMatrixVersionDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare const DEFAULT_OUTCOME_MATRIX_RULES: readonly OutcomeMatrixRuleDto[];
export declare class SessionOutcomeMatrixService {
    private readonly authz;
    private readonly auditLog;
    private readonly outbox;
    private readonly versions;
    constructor(authz: AuthorizationService, auditLog: IAuditLogService, outbox: IOutboxService);
    getActiveVersion(schoolId: string): SessionOutcomeMatrixVersionDto;
    getVersion(schoolId: string, version: number): SessionOutcomeMatrixVersionDto | null;
    markReferenced(schoolId: string, version: number): void;
    publishNewVersion(ctx: SchoolOperationContext, rules: readonly OutcomeMatrixRuleDto[]): Promise<SessionOutcomeMatrixVersionDto>;
}
//# sourceMappingURL=outcome-matrix.service.d.ts.map