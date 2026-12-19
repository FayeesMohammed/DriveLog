import crypto from 'node:crypto';
import { AuditAction, } from '@driveflow/contracts';
export class OtpError extends Error {
    constructor(message) {
        super(message);
        this.name = 'OtpError';
    }
}
export function normalizePhoneE164(raw, defaultCountryCode = '+1') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('+')) {
        const digits = trimmed.slice(1).replace(/\D/g, '');
        if (digits.length < 7 || digits.length > 15) {
            throw new OtpError('Invalid E.164 phone number');
        }
        return `+${digits}`;
    }
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
        throw new OtpError('Invalid phone number');
    }
    const cc = defaultCountryCode.startsWith('+') ? defaultCountryCode : `+${defaultCountryCode}`;
    return `${cc}${digits}`;
}
export function assertOtpStartupSafety(config) {
    if (config.nodeEnv === 'production' && config.allowTestOtpMode) {
        throw new Error('FATAL: Test OTP mode (allowTestOtpMode=true) is forbidden when NODE_ENV=production');
    }
}
export class OtpService {
    config;
    deliveryPort;
    auditLog;
    challenges = new Map();
    dailyCounts = new Map();
    constructor(config, deliveryPort, auditLog) {
        this.config = config;
        this.deliveryPort = deliveryPort;
        this.auditLog = auditLog;
        assertOtpStartupSafety(config);
    }
    hashCode(identifierE164, purpose, schoolId, code) {
        return crypto
            .createHmac('sha256', this.config.hmacSecret)
            .update(`${schoolId}:${purpose}:${identifierE164}:${code}`)
            .digest('hex');
    }
    async issueChallenge(ctx, params) {
        const nowMs = params.nowMs ?? Date.now();
        const identifierE164 = normalizePhoneE164(params.phone, params.defaultCountryCode);
        if (!this.deliveryPort) {
            throw new OtpError('OTP login unavailable: no OtpDelivery provider configured');
        }
        // Check 60s resend cooldown and invalidate previous open challenges for same identifier + purpose
        for (const ch of this.challenges.values()) {
            if (ch.identifierE164 === identifierE164 &&
                ch.purpose === params.purpose &&
                ch.schoolId === params.schoolId &&
                !ch.consumedAtMs &&
                !ch.voidedAtMs) {
                if (nowMs - ch.createdAtMs < 60_000) {
                    throw new OtpError('OTP resend cooldown active (60 seconds)');
                }
                ch.voidedAtMs = nowMs;
            }
        }
        // Rolling daily cap
        const dayKey = `${identifierE164}::${new Date(nowMs).toISOString().slice(0, 10)}`;
        const dailyCap = this.config.dailyCapPerIdentifier ?? 20;
        const entry = this.dailyCounts.get(dayKey) ?? { day: dayKey, count: 0 };
        if (entry.count >= dailyCap) {
            throw new OtpError('Daily OTP request cap exceeded');
        }
        entry.count += 1;
        this.dailyCounts.set(dayKey, entry);
        const code = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
        const challengeId = `otp_${crypto.randomUUID()}`;
        const ttlMs = 5 * 60_000;
        this.challenges.set(challengeId, {
            id: challengeId,
            schoolId: params.schoolId,
            identifierE164,
            purpose: params.purpose,
            codeHash: this.hashCode(identifierE164, params.purpose, params.schoolId, code),
            attempts: 0,
            expiresAtMs: nowMs + ttlMs,
            createdAtMs: nowMs,
            consumedAtMs: null,
            voidedAtMs: null,
        });
        await this.deliveryPort.sendOtp({
            schoolId: params.schoolId,
            identifier: identifierE164,
            code,
            purpose: params.purpose,
            correlationId: ctx.correlationId,
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.OTP_ISSUED,
            entityType: 'OtpChallenge',
            entityId: challengeId,
            afterMetadata: { purpose: params.purpose },
        });
        return { challengeId, expiresInSeconds: 300 };
    }
    async verifyChallenge(ctx, params) {
        const nowMs = params.nowMs ?? Date.now();
        const identifierE164 = normalizePhoneE164(params.phone, params.defaultCountryCode);
        const open = [...this.challenges.values()].find((ch) => ch.schoolId === params.schoolId &&
            ch.identifierE164 === identifierE164 &&
            ch.purpose === params.purpose &&
            !ch.consumedAtMs &&
            !ch.voidedAtMs);
        if (!open) {
            await this.auditLog.record({
                ctx,
                action: AuditAction.OTP_FAILED,
                entityType: 'OtpChallenge',
                entityId: 'none',
                afterMetadata: { reason: 'no_open_challenge' },
            });
            return false;
        }
        if (nowMs > open.expiresAtMs) {
            open.voidedAtMs = nowMs;
            await this.auditLog.record({
                ctx,
                action: AuditAction.OTP_FAILED,
                entityType: 'OtpChallenge',
                entityId: open.id,
                afterMetadata: { reason: 'expired' },
            });
            return false;
        }
        open.attempts += 1;
        const candidateHash = this.hashCode(identifierE164, params.purpose, params.schoolId, params.code);
        const match = crypto.timingSafeEqual(Buffer.from(candidateHash, 'hex'), Buffer.from(open.codeHash, 'hex'));
        if (!match) {
            if (open.attempts >= 5) {
                open.voidedAtMs = nowMs;
            }
            await this.auditLog.record({
                ctx,
                action: AuditAction.OTP_FAILED,
                entityType: 'OtpChallenge',
                entityId: open.id,
                afterMetadata: { attempts: open.attempts, voided: Boolean(open.voidedAtMs) },
            });
            return false;
        }
        open.consumedAtMs = nowMs;
        await this.auditLog.record({
            ctx,
            action: AuditAction.OTP_VERIFIED,
            entityType: 'OtpChallenge',
            entityId: open.id,
        });
        return true;
    }
}
//# sourceMappingURL=otp.service.js.map