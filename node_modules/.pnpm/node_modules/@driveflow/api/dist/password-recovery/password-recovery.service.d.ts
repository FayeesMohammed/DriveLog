import { IAuditLogService, OperationContext } from '@driveflow/contracts';
import { PasswordService } from '../authentication/password.service.js';
import { SessionService } from '../sessions/session.service.js';
import { Phase2Store } from '../users/identity-store.js';
export declare class PasswordRecoveryService {
    private readonly store;
    private readonly passwordService;
    private readonly sessionService;
    private readonly auditLog;
    private readonly tokens;
    constructor(store: Phase2Store, passwordService: PasswordService, sessionService: SessionService, auditLog: IAuditLogService);
    /**
     * Uniform response regardless of whether identifier exists (anti-enumeration).
     */
    requestReset(ctx: OperationContext, identifier: string, nowMs?: number): Promise<{
        accepted: true;
        issuedTokenForDevTest?: string;
    }>;
    completeReset(ctx: OperationContext, rawToken: string, newPassword: string, nowMs?: number): Promise<void>;
    adminResetCredentials(ctx: OperationContext, targetUserId: string, temporaryPassword: string): Promise<void>;
}
//# sourceMappingURL=password-recovery.service.d.ts.map