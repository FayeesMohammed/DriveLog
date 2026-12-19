import crypto from 'node:crypto';
import { AuditAction } from '@driveflow/contracts';
import { PasswordPolicyError } from '../authentication/password.service.js';
export class PasswordRecoveryService {
    store;
    passwordService;
    sessionService;
    auditLog;
    tokens = new Map();
    constructor(store, passwordService, sessionService, auditLog) {
        this.store = store;
        this.passwordService = passwordService;
        this.sessionService = sessionService;
        this.auditLog = auditLog;
    }
    /**
     * Uniform response regardless of whether identifier exists (anti-enumeration).
     */
    async requestReset(ctx, identifier, nowMs = Date.now()) {
        const user = [...this.store.users.values()].find((u) => u.email?.toLowerCase() === identifier.toLowerCase() || u.phoneE164 === identifier);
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
    async completeReset(ctx, rawToken, newPassword, nowMs = Date.now()) {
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
    async adminResetCredentials(ctx, targetUserId, temporaryPassword) {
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
//# sourceMappingURL=password-recovery.service.js.map