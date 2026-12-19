import { IIdempotencyService } from '@driveflow/contracts';
export declare class IdempotencyConflictError extends Error {
    constructor(message: string);
}
export declare function computeRequestFingerprint(payload: unknown): string;
export declare class IdempotencyService implements IIdempotencyService {
    private readonly records;
    private readonly inFlight;
    private makeCompositeKey;
    executeIdempotent<TResponse>(params: {
        schoolId: string;
        operation: string;
        key: string;
        payload: unknown;
        ttlSeconds?: number;
        handler: () => Promise<TResponse>;
        now?: Date;
    }): Promise<{
        replayed: boolean;
        response: TResponse;
    }>;
}
//# sourceMappingURL=idempotency.service.d.ts.map