import { IAuditLogService, OperationContext } from '@driveflow/contracts';
export declare class SessionAuthError extends Error {
    constructor(message: string);
}
export interface AccessTokenClaims {
    readonly sub: string;
    readonly aud: 'school' | 'platform';
    readonly sid: string;
    readonly membershipId: string | null;
    readonly schoolId: string | null;
    readonly securityVersion: number;
    readonly iat: number;
    readonly exp: number;
}
export interface StoredSession {
    id: string;
    userId: string;
    membershipId: string | null;
    schoolId: string | null;
    familyId: string;
    securityVersion: number;
    isPlatform: boolean;
    deviceLabel: string;
    ipPrefix: string;
    userAgent: string;
    refreshHash: string;
    usedRefreshHashes: Set<string>;
    expiresAtMs: number;
    lastSeenAtMs: number;
    revokedAtMs: number | null;
}
export declare class SessionService {
    private readonly jwtSecret;
    private readonly auditLog;
    private readonly sessions;
    private readonly families;
    private readonly userSecurityVersions;
    constructor(jwtSecret: string, auditLog: IAuditLogService);
    getSecurityVersion(userId: string): number;
    bumpSecurityVersion(userId: string): number;
    private signAccessToken;
    verifyAccessToken(token: string, expectedAudience: 'school' | 'platform', nowMs?: number): AccessTokenClaims;
    createSession(ctx: OperationContext, params: {
        userId: string;
        membershipId: string | null;
        schoolId: string | null;
        isPlatform: boolean;
        deviceLabel?: string;
        ipPrefix?: string;
        userAgent?: string;
        accessTtlSeconds?: number;
        refreshTtlSeconds?: number;
        nowMs?: number;
    }): Promise<{
        sessionId: string;
        accessToken: string;
        refreshToken: string;
    }>;
    rotateRefreshToken(ctx: OperationContext, sessionId: string, refreshToken: string, nowMs?: number): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    revokeSession(ctx: OperationContext, sessionId: string): Promise<void>;
    revokeAllUserSessions(ctx: OperationContext, userId: string): Promise<void>;
    listUserSessions(userId: string): readonly StoredSession[];
}
//# sourceMappingURL=session.service.d.ts.map