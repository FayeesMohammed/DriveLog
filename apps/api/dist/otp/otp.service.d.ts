import { IAuditLogService, IOtpDeliveryPort, OperationContext, OtpPurpose } from '@driveflow/contracts';
export declare class OtpError extends Error {
    constructor(message: string);
}
export declare function normalizePhoneE164(raw: string, defaultCountryCode?: string): string;
export interface OtpConfig {
    readonly hmacSecret: string;
    readonly nodeEnv: string;
    readonly allowTestOtpMode: boolean;
    readonly dailyCapPerIdentifier?: number;
}
export declare function assertOtpStartupSafety(config: OtpConfig): void;
export declare class OtpService {
    private readonly config;
    private readonly deliveryPort;
    private readonly auditLog;
    private readonly challenges;
    private readonly dailyCounts;
    constructor(config: OtpConfig, deliveryPort: IOtpDeliveryPort | null, auditLog: IAuditLogService);
    private hashCode;
    issueChallenge(ctx: OperationContext, params: {
        schoolId: string;
        phone: string;
        defaultCountryCode?: string;
        purpose: OtpPurpose;
        nowMs?: number;
    }): Promise<{
        challengeId: string;
        expiresInSeconds: number;
    }>;
    verifyChallenge(ctx: OperationContext, params: {
        schoolId: string;
        phone: string;
        defaultCountryCode?: string;
        purpose: OtpPurpose;
        code: string;
        nowMs?: number;
    }): Promise<boolean>;
}
//# sourceMappingURL=otp.service.d.ts.map