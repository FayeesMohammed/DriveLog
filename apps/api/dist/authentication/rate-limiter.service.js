export class RateLimitError extends Error {
    retryAfterSeconds;
    constructor(message, retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = retryAfterSeconds;
        this.name = 'RateLimitError';
    }
}
/**
 * Exponential backoff rate limiter per account and per IP.
 * Never permanently locks out an account (prevents victim DoS).
 */
export class ExponentialRateLimiter {
    freeAttempts;
    baseBackoffMs;
    maxBackoffMs;
    buckets = new Map();
    constructor(freeAttempts = 5, baseBackoffMs = 1_000, maxBackoffMs = 15 * 60_000) {
        this.freeAttempts = freeAttempts;
        this.baseBackoffMs = baseBackoffMs;
        this.maxBackoffMs = maxBackoffMs;
    }
    assertAllowed(key, nowMs = Date.now()) {
        const b = this.buckets.get(key);
        if (b && b.blockedUntilMs > nowMs) {
            const waitSec = Math.ceil((b.blockedUntilMs - nowMs) / 1000);
            throw new RateLimitError(`Too many attempts. Retry in ${waitSec}s`, waitSec);
        }
    }
    recordFailure(key, nowMs = Date.now()) {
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
    reset(key) {
        this.buckets.delete(key);
    }
}
//# sourceMappingURL=rate-limiter.service.js.map