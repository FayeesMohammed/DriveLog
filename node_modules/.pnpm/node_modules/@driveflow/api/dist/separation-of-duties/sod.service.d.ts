import { IAuditLogService, ISeparationOfDutiesService, OperationContext, SchoolOperationContext, SoDRuleKey } from '@driveflow/contracts';
import { Phase2Store, StoredSoDWaiver } from '../users/identity-store.js';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class SeparationOfDutiesError extends Error {
    constructor(message: string);
}
export declare class SeparationOfDutiesService implements ISeparationOfDutiesService {
    private readonly store;
    private readonly authz;
    private readonly auditLog;
    constructor(store: Phase2Store, authz: AuthorizationService, auditLog: IAuditLogService);
    createWaiver(ctx: SchoolOperationContext, params: {
        ruleKey: SoDRuleKey;
        reason: string;
    }): Promise<StoredSoDWaiver>;
    assertSeparationOfDuties(params: {
        ctx: OperationContext;
        ruleKey: SoDRuleKey;
        initiatorId: string;
        approverId: string;
        concernedSubjectId?: string | null;
        collectorId?: string | null;
    }): Promise<{
        waived: boolean;
        waiverId: string | null;
    }>;
}
//# sourceMappingURL=sod.service.d.ts.map