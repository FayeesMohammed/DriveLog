import crypto from 'node:crypto';
import {
  AuditAction,
  IAuditLogService,
  IOtpDeliveryPort,
  OperationContext,
  OtpPurpose,
} from '@driveflow/contracts';

export class OtpError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OtpError';
  }
}

export function normalizePhoneE164(raw: string, defaultCountryCode: string = '+1'): string {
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

export interface OtpConfig {
  readonly hmacSecret: string;
  readonly nodeEnv: string;
  readonly allowTestOtpMode: boolean;
  readonly dailyCapPerIdentifier?: number;
}

interface StoredOtpChallenge {
  id: string;
  schoolId: string;
  identifierE164: string;
  purpose: OtpPurpose;
  codeHash: string;
  attempts: number;
  expiresAtMs: number;
  createdAtMs: number;
  consumedAtMs: number | null;
  voidedAtMs: number | null;
}

export function assertOtpStartupSafety(config: OtpConfig): void {
  if (config.nodeEnv === 'production' && config.allowTestOtpMode) {
    throw new Error(
      'FATAL: Test OTP mode (allowTestOtpMode=true) is forbidden when NODE_ENV=production',
    );
  }
}

export class OtpService {
  private readonly challenges = new Map<string, StoredOtpChallenge>();
  private readonly dailyCounts = new Map<string, { day: string; count: number }>();

  constructor(
    private readonly config: OtpConfig,
    private readonly deliveryPort: IOtpDeliveryPort | null,
    private readonly auditLog: IAuditLogService,
  ) {
    assertOtpStartupSafety(config);
  }

  private hashCode(identifierE164: string, purpose: OtpPurpose, schoolId: string, code: string): string {
    return crypto
      .createHmac('sha256', this.config.hmacSecret)
      .update(`${schoolId}:${purpose}:${identifierE164}:${code}`)
      .digest('hex');
  }

  async issueChallenge(
    ctx: OperationContext,
    params: {
      schoolId: string;
      phone: string;
      defaultCountryCode?: string;
      purpose: OtpPurpose;
      nowMs?: number;
    },
  ): Promise<{ challengeId: string; expiresInSeconds: number }> {
    const nowMs = params.nowMs ?? Date.now();
    const identifierE164 = normalizePhoneE164(params.phone, params.defaultCountryCode);

    if (!this.deliveryPort) {
      throw new OtpError(
        'OTP login unavailable: no OtpDelivery provider configured',
      );
    }

    // Check 60s resend cooldown and invalidate previous open challenges for same identifier + purpose
    for (const ch of this.challenges.values()) {
      if (
        ch.identifierE164 === identifierE164 &&
        ch.purpose === params.purpose &&
        ch.schoolId === params.schoolId &&
        !ch.consumedAtMs &&
        !ch.voidedAtMs
      ) {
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

  async verifyChallenge(
    ctx: OperationContext,
    params: {
      schoolId: string;
      phone: string;
      defaultCountryCode?: string;
      purpose: OtpPurpose;
      code: string;
      nowMs?: number;
    },
  ): Promise<boolean> {
    const nowMs = params.nowMs ?? Date.now();
    const identifierE164 = normalizePhoneE164(params.phone, params.defaultCountryCode);

    const open = [...this.challenges.values()].find(
      (ch) =>
        ch.schoolId === params.schoolId &&
        ch.identifierE164 === identifierE164 &&
        ch.purpose === params.purpose &&
        !ch.consumedAtMs &&
        !ch.voidedAtMs,
    );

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
    const candidateHash = this.hashCode(
      identifierE164,
      params.purpose,
      params.schoolId,
      params.code,
    );

    const match = crypto.timingSafeEqual(
      Buffer.from(candidateHash, 'hex'),
      Buffer.from(open.codeHash, 'hex'),
    );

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
