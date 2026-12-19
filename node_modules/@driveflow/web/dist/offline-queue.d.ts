import { OfflineRequestState } from '@driveflow/contracts';
export type OfflineAllowedAction = 'SOS_REQUEST' | 'SESSION_NOTE';
export interface OfflineQueuedRequest {
    readonly id: string;
    readonly idempotencyKey: string;
    readonly actionType: OfflineAllowedAction;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly userId: string;
    readonly payload: Record<string, unknown>;
    readonly state: OfflineRequestState;
    readonly attempts: number;
    readonly lastError: string | null;
    readonly createdAt: string;
    readonly confirmedAt: string | null;
}
export interface OfflineStorageAdapter {
    load(): Promise<OfflineQueuedRequest[]>;
    save(items: OfflineQueuedRequest[]): Promise<void>;
}
export declare class InMemoryOfflineStorage implements OfflineStorageAdapter {
    private items;
    load(): Promise<OfflineQueuedRequest[]>;
    save(items: OfflineQueuedRequest[]): Promise<void>;
}
export type OfflineTransport = (request: OfflineQueuedRequest) => Promise<{
    ok: boolean;
    error?: string;
}>;
/**
 * Reusable offline-tolerant request queue for explicitly flagged actions
 * (SOS_REQUEST, SESSION_NOTE). Disallows financial operations offline and
 * never marks an unconfirmed request as CONFIRMED.
 */
export declare class OfflineRequestQueue {
    private readonly storage;
    private readonly transport;
    private queue;
    private loaded;
    constructor(storage: OfflineStorageAdapter, transport: OfflineTransport);
    private ensureLoaded;
    enqueue(params: {
        idempotencyKey: string;
        actionType: string;
        schoolId: string;
        branchId?: string | null;
        userId: string;
        payload: Record<string, unknown>;
    }): Promise<OfflineQueuedRequest>;
    flush(): Promise<{
        confirmed: number;
        failed: number;
    }>;
    list(): Promise<readonly OfflineQueuedRequest[]>;
}
//# sourceMappingURL=offline-queue.d.ts.map