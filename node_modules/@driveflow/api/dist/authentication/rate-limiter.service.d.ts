export declare class RateLimitError extends Error {
    readonly retryAfterSeconds: number;
    constructor(message: string, retryAfterSeconds: number);
}
/**
 * Exponential backoff rate limiter per account and per IP.
 * Never permanently locks out an account (prevents victim DoS).
 */
export declare class ExponentialRateLimiter {
    private readonly freeAttempts;
    private readonly baseBackoffMs;
    private readonly maxBackoffMs;
    private readonly buckets;
    constructor(freeAttempts?: number, baseBackoffMs?: number, maxBackoffMs?: number);
    assertAllowed(key: string, nowMs?: number): void;
    recordFailure(key: string, nowMs?: number): number;
    reset(key: string): void;
}
//# sourceMappingURL=rate-limiter.service.d.ts.map