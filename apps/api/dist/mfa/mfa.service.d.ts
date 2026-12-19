import { IAuditLogService, OperationContext } from '@driveflow/contracts';
export declare function generateTotpCode(secretBase32: string, timeMs?: number): string;
export declare class MfaService {
    private readonly auditLog;
    private readonly records;
    constructor(auditLog: IAuditLogService);
    enroll(ctx: OperationContext, userId: string): Promise<{
        secretBase32: string;
        recoveryCodes: string[];
    }>;
    isEnrolled(userId: string): boolean;
    verifyTotpOrRecovery(ctx: OperationContext, userId: string, code: string, nowMs?: number): Promise<boolean>;
}
//# sourceMappingURL=mfa.service.d.ts.map