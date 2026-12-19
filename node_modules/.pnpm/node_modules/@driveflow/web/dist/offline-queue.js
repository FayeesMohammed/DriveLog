import { OfflineRequestState } from '@driveflow/contracts';
const ALLOWED_OFFLINE_ACTIONS = new Set([
    'SOS_REQUEST',
    'SESSION_NOTE',
]);
export class InMemoryOfflineStorage {
    items = [];
    async load() {
        return [...this.items];
    }
    async save(items) {
        this.items = [...items];
    }
}
/**
 * Reusable offline-tolerant request queue for explicitly flagged actions
 * (SOS_REQUEST, SESSION_NOTE). Disallows financial operations offline and
 * never marks an unconfirmed request as CONFIRMED.
 */
export class OfflineRequestQueue {
    storage;
    transport;
    queue = [];
    loaded = false;
    constructor(storage, transport) {
        this.storage = storage;
        this.transport = transport;
    }
    async ensureLoaded() {
        if (!this.loaded) {
            this.queue = await this.storage.load();
            this.loaded = true;
        }
    }
    async enqueue(params) {
        if (!ALLOWED_OFFLINE_ACTIONS.has(params.actionType)) {
            throw new Error(`Action '${params.actionType}' is not permitted in offline queue (financial/restricted operations require online confirmation)`);
        }
        await this.ensureLoaded();
        const existing = this.queue.find((q) => q.schoolId === params.schoolId &&
            q.idempotencyKey === params.idempotencyKey);
        if (existing) {
            return existing;
        }
        const entry = {
            id: `off_${params.idempotencyKey}`,
            idempotencyKey: params.idempotencyKey,
            actionType: params.actionType,
            schoolId: params.schoolId,
            branchId: params.branchId ?? null,
            userId: params.userId,
            payload: params.payload,
            state: OfflineRequestState.PENDING_LOCAL,
            attempts: 0,
            lastError: null,
            createdAt: new Date().toISOString(),
            confirmedAt: null,
        };
        this.queue.push(entry);
        await this.storage.save(this.queue);
        return entry;
    }
    async flush() {
        await this.ensureLoaded();
        let confirmed = 0;
        let failed = 0;
        for (let i = 0; i < this.queue.length; i += 1) {
            const item = this.queue[i];
            if (item.state === OfflineRequestState.CONFIRMED) {
                continue;
            }
            try {
                const res = await this.transport(item);
                if (res.ok) {
                    this.queue[i] = {
                        ...item,
                        state: OfflineRequestState.CONFIRMED,
                        attempts: item.attempts + 1,
                        lastError: null,
                        confirmedAt: new Date().toISOString(),
                    };
                    confirmed += 1;
                }
                else {
                    this.queue[i] = {
                        ...item,
                        state: OfflineRequestState.FAILED,
                        attempts: item.attempts + 1,
                        lastError: res.error ?? 'Backend rejected request',
                    };
                    failed += 1;
                }
            }
            catch (err) {
                this.queue[i] = {
                    ...item,
                    state: OfflineRequestState.FAILED,
                    attempts: item.attempts + 1,
                    lastError: err instanceof Error ? err.message : 'Network error',
                };
                failed += 1;
            }
        }
        await this.storage.save(this.queue);
        return { confirmed, failed };
    }
    async list() {
        await this.ensureLoaded();
        return [...this.queue];
    }
}
//# sourceMappingURL=offline-queue.js.map