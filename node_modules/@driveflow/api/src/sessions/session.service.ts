import crypto from 'node:crypto';
import { AuditAction, IAuditLogService, OperationContext } from '@driveflow/contracts';

export class SessionAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SessionAuthError';
  }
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

interface TokenFamily {
  id: string;
  userId: string;
  revokedAtMs: number | null;
}

export class SessionService {
  private readonly sessions = new Map<string, StoredSession>();
  private readonly families = new Map<string, TokenFamily>();
  private readonly userSecurityVersions = new Map<string, number>();

  constructor(
    private readonly jwtSecret: string,
    private readonly auditLog: IAuditLogService,
  ) {}

  getSecurityVersion(userId: string): number {
    return this.userSecurityVersions.get(userId) ?? 1;
  }

  bumpSecurityVersion(userId: string): number {
    const next = this.getSecurityVersion(userId) + 1;
    this.userSecurityVersions.set(userId, next);
    return next;
  }

  private signAccessToken(claims: AccessTokenClaims): string {
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const sig = crypto
      .createHmac('sha256', this.jwtSecret)
      .update(payload)
      .digest('base64url');
    return `${payload}.${sig}`;
  }

  verifyAccessToken(
    token: string,
    expectedAudience: 'school' | 'platform',
    nowMs: number = Date.now(),
  ): AccessTokenClaims {
    const [payload, sig] = token.split('.');
    if (!payload || !sig) {
      throw new SessionAuthError('Malformed access token');
    }
    const expectedSig = crypto
      .createHmac('sha256', this.jwtSecret)
      .update(payload)
      .digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      throw new SessionAuthError('Invalid access token signature');
    }

    const claims = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as AccessTokenClaims;

    if (claims.aud !== expectedAudience) {
      throw new SessionAuthError(
        `Token audience mismatch: expected ${expectedAudience}`,
      );
    }
    if (nowMs >= claims.exp * 1000) {
      throw new SessionAuthError('Access token expired');
    }

    const session = this.sessions.get(claims.sid);
    if (!session || session.revokedAtMs) {
      throw new SessionAuthError('Session revoked');
    }
    const family = this.families.get(session.familyId);
    if (!family || family.revokedAtMs) {
      throw new SessionAuthError('Session token family revoked');
    }
    if (claims.securityVersion !== this.getSecurityVersion(claims.sub)) {
      throw new SessionAuthError('Session invalidated by securityVersion change');
    }

    session.lastSeenAtMs = nowMs;
    return claims;
  }

  async createSession(
    ctx: OperationContext,
    params: {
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
    },
  ): Promise<{ sessionId: string; accessToken: string; refreshToken: string }> {
    const nowMs = params.nowMs ?? Date.now();
    const accessTtl = Math.min(params.accessTtlSeconds ?? 900, 900); // max 15 min
    const refreshTtl = params.refreshTtlSeconds ?? (params.isPlatform ? 4 * 3600 : 24 * 3600);

    const familyId = `fam_${crypto.randomUUID()}`;
    this.families.set(familyId, { id: familyId, userId: params.userId, revokedAtMs: null });

    const sessionId = `ses_${crypto.randomUUID()}`;
    const refreshToken = crypto.randomBytes(32).toString('base64url');
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const secVer = this.getSecurityVersion(params.userId);

    this.sessions.set(sessionId, {
      id: sessionId,
      userId: params.userId,
      membershipId: params.membershipId,
      schoolId: params.schoolId,
      familyId,
      securityVersion: secVer,
      isPlatform: params.isPlatform,
      deviceLabel: params.deviceLabel ?? 'Unknown Device',
      ipPrefix: params.ipPrefix ?? '0.0.0',
      userAgent: params.userAgent ?? 'DriveFlow-Client',
      refreshHash,
      usedRefreshHashes: new Set(),
      expiresAtMs: nowMs + refreshTtl * 1000,
      lastSeenAtMs: nowMs,
      revokedAtMs: null,
    });

    const iat = Math.floor(nowMs / 1000);
    const accessToken = this.signAccessToken({
      sub: params.userId,
      aud: params.isPlatform ? 'platform' : 'school',
      sid: sessionId,
      membershipId: params.membershipId,
      schoolId: params.schoolId,
      securityVersion: secVer,
      iat,
      exp: iat + accessTtl,
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.LOGIN_SUCCEEDED,
      entityType: 'Session',
      entityId: sessionId,
      afterMetadata: { isPlatform: params.isPlatform },
    });

    return { sessionId, accessToken, refreshToken };
  }

  async rotateRefreshToken(
    ctx: OperationContext,
    sessionId: string,
    refreshToken: string,
    nowMs: number = Date.now(),
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const session = this.sessions.get(sessionId);
    if (!session || session.revokedAtMs || nowMs >= session.expiresAtMs) {
      throw new SessionAuthError('Invalid or expired session');
    }

    const presentedHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    if (session.usedRefreshHashes.has(presentedHash)) {
      // Reuse detected -> revoke entire token family!
      const family = this.families.get(session.familyId);
      if (family) {
        family.revokedAtMs = nowMs;
      }
      for (const s of this.sessions.values()) {
        if (s.familyId === session.familyId) {
          s.revokedAtMs = nowMs;
        }
      }
      await this.auditLog.record({
        ctx,
        action: AuditAction.REFRESH_REUSE_DETECTED,
        entityType: 'RefreshTokenFamily',
        entityId: session.familyId,
      });
      throw new SessionAuthError('Refresh token reuse detected; token family revoked');
    }

    if (presentedHash !== session.refreshHash) {
      throw new SessionAuthError('Invalid refresh token');
    }

    session.usedRefreshHashes.add(presentedHash);
    const nextRefresh = crypto.randomBytes(32).toString('base64url');
    session.refreshHash = crypto.createHash('sha256').update(nextRefresh).digest('hex');
    session.lastSeenAtMs = nowMs;

    const secVer = this.getSecurityVersion(session.userId);
    session.securityVersion = secVer;
    const iat = Math.floor(nowMs / 1000);
    const accessToken = this.signAccessToken({
      sub: session.userId,
      aud: session.isPlatform ? 'platform' : 'school',
      sid: session.id,
      membershipId: session.membershipId,
      schoolId: session.schoolId,
      securityVersion: secVer,
      iat,
      exp: iat + 900,
    });

    return { accessToken, refreshToken: nextRefresh };
  }

  async revokeSession(ctx: OperationContext, sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session) return;
    session.revokedAtMs = Date.now();
    const family = this.families.get(session.familyId);
    if (family) family.revokedAtMs = Date.now();

    await this.auditLog.record({
      ctx,
      action: AuditAction.SESSION_REVOKED,
      entityType: 'Session',
      entityId: sessionId,
    });
  }

  async revokeAllUserSessions(ctx: OperationContext, userId: string): Promise<void> {
    const nowMs = Date.now();
    for (const s of this.sessions.values()) {
      if (s.userId === userId && !s.revokedAtMs) {
        s.revokedAtMs = nowMs;
      }
    }
    for (const f of this.families.values()) {
      if (f.userId === userId && !f.revokedAtMs) {
        f.revokedAtMs = nowMs;
      }
    }
    this.bumpSecurityVersion(userId);
    await this.auditLog.record({
      ctx,
      action: AuditAction.SESSION_REVOKED,
      entityType: 'User',
      entityId: userId,
    });
  }

  listUserSessions(userId: string): readonly StoredSession[] {
    return [...this.sessions.values()].filter((s) => s.userId === userId);
  }
}
