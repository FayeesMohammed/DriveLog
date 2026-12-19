export class RateLimitError extends Error {
  constructor(message: string, public readonly retryAfterSeconds: number) {
    super(message);
    this.name = 'RateLimitError';
  }
}

interface Bucket {
  failures: number;
  blockedUntilMs: number;
}

/**
 * Exponential backoff rate limiter per account and per IP.
 * Never permanently locks out an account (prevents victim DoS).
 */
export class ExponentialRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly freeAttempts: number = 5,
    private readonly baseBackoffMs: number = 1_000,
    private readonly maxBackoffMs: number = 15 * 60_000,
  ) {}

  assertAllowed(key: string, nowMs: number = Date.now()): void {
    const b = this.buckets.get(key);
    if (b && b.blockedUntilMs > nowMs) {
      const waitSec = Math.ceil((b.blockedUntilMs - nowMs) / 1000);
      throw new RateLimitError(
        `Too many attempts. Retry in ${waitSec}s`,
        waitSec,
      );
    }
  }

  recordFailure(key: string, nowMs: number = Date.now()): number {
    const b = this.buckets.get(key) ?? { failures: 0, blockedUntilMs: 0 };
    b.failures += 1;
    if (b.failures > this.freeAttempts) {
      const exp = b.failures - this.freeAttempts - 1;
      const delay = Math.min(this.baseBackoffMs * Math.pow(2, exp), this.maxBackoffMs);
      b.blockedUntilMs = nowMs + delay;
    }
    this.buckets.set(key, b);
    return b.failures;
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}
