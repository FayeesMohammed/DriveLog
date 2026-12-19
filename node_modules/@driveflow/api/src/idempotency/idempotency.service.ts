import crypto from 'node:crypto';
import {
  IIdempotencyService,
  IdempotencyRecord,
  IdempotencyStatus,
} from '@driveflow/contracts';

export class IdempotencyConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdempotencyConflictError';
  }
}

export function computeRequestFingerprint(payload: unknown): string {
  const canonical = JSON.stringify(payload ?? null);
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export class IdempotencyService implements IIdempotencyService {
  private readonly records = new Map<string, IdempotencyRecord>();
  private readonly inFlight = new Map<string, Promise<unknown>>();

  private makeCompositeKey(schoolId: string, operation: string, key: string): string {
    return `${schoolId}::${operation}::${key}`;
  }

  async executeIdempotent<TResponse>(params: {
    schoolId: string;
    operation: string;
    key: string;
    payload: unknown;
    ttlSeconds?: number;
    handler: () => Promise<TResponse>;
    now?: Date;
  }): Promise<{ replayed: boolean; response: TResponse }> {
    const compositeKey = this.makeCompositeKey(
      params.schoolId,
      params.operation,
      params.key,
    );
    const fingerprint = computeRequestFingerprint(params.payload);
    const nowMs = (params.now ?? new Date()).getTime();

    const existing = this.records.get(compositeKey);
    if (existing) {
      const isExpired = new Date(existing.expiresAt).getTime() <= nowMs;
      if (!isExpired) {
        if (existing.requestFingerprint !== fingerprint) {
          throw new IdempotencyConflictError(
            'Idempotency key reused with a different request payload',
          );
        }
        if (existing.status === IdempotencyStatus.COMPLETED) {
          return {
            replayed: true,
            response: existing.response as TResponse,
          };
        }
        if (existing.status === IdempotencyStatus.IN_PROGRESS) {
          const pending = this.inFlight.get(compositeKey);
          if (pending) {
            const response = (await pending) as TResponse;
            return { replayed: true, response };
          }
        }
      } else {
        this.records.delete(compositeKey);
      }
    }

    const ttlMs = (params.ttlSeconds ?? 86400) * 1000;
    const createdIso = new Date(nowMs).toISOString();
    const expiresIso = new Date(nowMs + ttlMs).toISOString();

    this.records.set(compositeKey, {
      schoolId: params.schoolId,
      operation: params.operation,
      key: params.key,
      requestFingerprint: fingerprint,
      status: IdempotencyStatus.IN_PROGRESS,
      response: null,
      expiresAt: expiresIso,
      createdAt: createdIso,
    });

    const executionPromise = params.handler();
    this.inFlight.set(compositeKey, executionPromise);

    try {
      const result = await executionPromise;
      this.records.set(compositeKey, {
        schoolId: params.schoolId,
        operation: params.operation,
        key: params.key,
        requestFingerprint: fingerprint,
        status: IdempotencyStatus.COMPLETED,
        response: result,
        expiresAt: expiresIso,
        createdAt: createdIso,
      });
      return { replayed: false, response: result };
    } catch (err) {
      this.records.delete(compositeKey);
      throw err;
    } finally {
      this.inFlight.delete(compositeKey);
    }
  }
}
