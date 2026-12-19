import crypto from 'node:crypto';
import { AuditAction, IAuditLogService, OperationContext } from '@driveflow/contracts';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32Decode(str: string): Buffer {
  const clean = str.replace(/=+$/, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpCode(secretBase32: string, timeMs: number = Date.now()): string {
  const key = base32Decode(secretBase32);
  const counter = Math.floor(timeMs / 30_000);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(bin % 1_000_000).padStart(6, '0');
}

interface StoredMfa {
  userId: string;
  secretBase32: string;
  recoveryCodeHashes: string[];
  enabledAt: string;
}

export class MfaService {
  private readonly records = new Map<string, StoredMfa>();

  constructor(private readonly auditLog: IAuditLogService) {}

  async enroll(
    ctx: OperationContext,
    userId: string,
  ): Promise<{ secretBase32: string; recoveryCodes: string[] }> {
    const secretBase32 = base32Encode(crypto.randomBytes(20));
    const recoveryCodes = Array.from({ length: 6 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase(),
    );
    const recoveryCodeHashes = recoveryCodes.map((c) =>
      crypto.createHash('sha256').update(c).digest('hex'),
    );

    this.records.set(userId, {
      userId,
      secretBase32,
      recoveryCodeHashes,
      enabledAt: new Date().toISOString(),
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.MFA_ENROLLED,
      entityType: 'MfaCredential',
      entityId: userId,
    });

    return { secretBase32, recoveryCodes };
  }

  isEnrolled(userId: string): boolean {
    return this.records.has(userId);
  }

  async verifyTotpOrRecovery(
    ctx: OperationContext,
    userId: string,
    code: string,
    nowMs: number = Date.now(),
  ): Promise<boolean> {
    const rec = this.records.get(userId);
    if (!rec) return false;

    for (const drift of [-30_000, 0, 30_000]) {
      const expected = generateTotpCode(rec.secretBase32, nowMs + drift);
      if (
        code.length === expected.length &&
        crypto.timingSafeEqual(Buffer.from(code), Buffer.from(expected))
      ) {
        await this.auditLog.record({
          ctx,
          action: AuditAction.MFA_VERIFIED,
          entityType: 'MfaCredential',
          entityId: userId,
        });
        return true;
      }
    }

    const hash = crypto.createHash('sha256').update(code.toUpperCase()).digest('hex');
    const idx = rec.recoveryCodeHashes.indexOf(hash);
    if (idx !== -1) {
      rec.recoveryCodeHashes.splice(idx, 1);
      await this.auditLog.record({
        ctx,
        action: AuditAction.MFA_VERIFIED,
        entityType: 'MfaCredential',
        entityId: userId,
        afterMetadata: { usedRecoveryCode: true },
      });
      return true;
    }

    return false;
  }
}
