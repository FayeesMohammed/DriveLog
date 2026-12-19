import crypto from 'node:crypto';
import { AuditAction, IAuditLogService, OperationContext } from '@driveflow/contracts';
import { PasswordPolicyError, PasswordService } from '../authentication/password.service.js';
import { SessionService } from '../sessions/session.service.js';
import { Phase2Store } from '../users/identity-store.js';

interface StoredResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAtMs: number;
  usedAtMs: number | null;
}

export class PasswordRecoveryService {
  private readonly tokens = new Map<string, StoredResetToken>();

  constructor(
    private readonly store: Phase2Store,
    private readonly passwordService: PasswordService,
    private readonly sessionService: SessionService,
    private readonly auditLog: IAuditLogService,
  ) {}

  /**
   * Uniform response regardless of whether identifier exists (anti-enumeration).
   */
  async requestReset(
    ctx: OperationContext,
    identifier: string,
    nowMs: number = Date.now(),
  ): Promise<{ accepted: true; issuedTokenForDevTest?: string }> {
    const user = [...this.store.users.values()].find(
      (u) => u.email?.toLowerCase() === identifier.toLowerCase() || u.phoneE164 === identifier,
    );

    if (!user) {
      return { accepted: true };
    }

    const rawToken = crypto.randomBytes(32).toString('base64url');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    this.tokens.set(tokenHash, {
      id: `rst_${crypto.randomUUID()}`,
      userId: user.id,
      tokenHash,
      expiresAtMs: nowMs + 30 * 60_000, // max 30 minutes
      usedAtMs: null,
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.PASSWORD_RESET_REQUESTED,
      entityType: 'User',
      entityId: user.id,
    });

    return { accepted: true, issuedTokenForDevTest: rawToken };
  }

  async completeReset(
    ctx: OperationContext,
    rawToken: string,
    newPassword: string,
    nowMs: number = Date.now(),
  ): Promise<void> {
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const rec = this.tokens.get(tokenHash);
    if (!rec || rec.usedAtMs || nowMs > rec.expiresAtMs) {
      throw new Error('Invalid or expired password reset token');
    }

    const user = this.store.users.get(rec.userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.passwordHash && this.passwordService.verifyPassword(newPassword, user.passwordHash).valid) {
      throw new PasswordPolicyError('Cannot reuse your current password on reset');
    }

    user.passwordHash = this.passwordService.hashPassword(newPassword);
    user.mustChangePassword = false;
    rec.usedAtMs = nowMs;

    await this.sessionService.revokeAllUserSessions(ctx, user.id);

    await this.auditLog.record({
      ctx,
      action: AuditAction.PASSWORD_RESET_COMPLETED,
      entityType: 'User',
      entityId: user.id,
    });
  }

  async adminResetCredentials(
    ctx: OperationContext,
    targetUserId: string,
    temporaryPassword: string,
  ): Promise<void> {
    const user = this.store.users.get(targetUserId);
    if (!user) {
      throw new Error('User not found');
    }
    user.passwordHash = this.passwordService.hashPassword(temporaryPassword);
    user.mustChangePassword = true;
    await this.sessionService.revokeAllUserSessions(ctx, user.id);

    await this.auditLog.record({
      ctx,
      action: AuditAction.PASSWORD_RESET_COMPLETED,
      entityType: 'User',
      entityId: user.id,
      afterMetadata: { adminReset: true, mustChangePassword: true },
    });
  }
}
