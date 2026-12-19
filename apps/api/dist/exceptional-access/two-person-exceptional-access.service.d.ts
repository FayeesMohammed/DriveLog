import { IAuditLogService, IOutboxService, PlatformOperationContext } from '@driveflow/contracts';
import { Phase2Store, StoredTwoPersonExceptionalGrant } from '../users/identity-store.js';
export declare class TwoPersonExceptionalAccessService {
    private readonly store;
    private readonly outbox;
    private readonly auditLog;
    constructor(store: Phase2Store, outbox: IOutboxService, auditLog: IAuditLogService);
    requestGrant(ctx: PlatformOperationContext, params: {
        schoolId: string;
        reason: string;
        dataClasses: string[];
        durationHours: number;
        nowMs?: number;
    }): Promise<StoredTwoPersonExceptionalGrant>;
    approveGrant(ctx: PlatformOperationContext, grantId: string, nowMs?: number): Promise<StoredTwoPersonExceptionalGrant>;
    hasActiveAccess(platformAdminId: string, schoolId: string, dataClass: string, nowMs?: number): boolean;
}
//# sourceMappingURL=two-person-exceptional-access.service.d.ts.map