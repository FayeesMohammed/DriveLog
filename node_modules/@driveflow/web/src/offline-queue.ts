import { OfflineRequestState } from '@driveflow/contracts';

export type OfflineAllowedAction = 'SOS_REQUEST' | 'SESSION_NOTE';

const ALLOWED_OFFLINE_ACTIONS = new Set<string>([
  'SOS_REQUEST',
  'SESSION_NOTE',
]);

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

export class InMemoryOfflineStorage implements OfflineStorageAdapter {
  private items: OfflineQueuedRequest[] = [];
  async load(): Promise<OfflineQueuedRequest[]> {
    return [...this.items];
  }
  async save(items: OfflineQueuedRequest[]): Promise<void> {
    this.items = [...items];
  }
}

export type OfflineTransport = (
  request: OfflineQueuedRequest,
) => Promise<{ ok: boolean; error?: string }>;

/**
 * Reusable offline-tolerant request queue for explicitly flagged actions
 * (SOS_REQUEST, SESSION_NOTE). Disallows financial operations offline and
 * never marks an unconfirmed request as CONFIRMED.
 */
export class OfflineRequestQueue {
  private queue: OfflineQueuedRequest[] = [];
  private loaded = false;

  constructor(
    private readonly storage: OfflineStorageAdapter,
    private readonly transport: OfflineTransport,
  ) {}

  private async ensureLoaded(): Promise<void> {
    if (!this.loaded) {
      this.queue = await this.storage.load();
      this.loaded = true;
    }
  }

  async enqueue(params: {
    idempotencyKey: string;
    actionType: string;
    schoolId: string;
    branchId?: string | null;
    userId: string;
    payload: Record<string, unknown>;
  }): Promise<OfflineQueuedRequest> {
    if (!ALLOWED_OFFLINE_ACTIONS.has(params.actionType)) {
      throw new Error(
        `Action '${params.actionType}' is not permitted in offline queue (financial/restricted operations require online confirmation)`,
      );
    }

    await this.ensureLoaded();

    const existing = this.queue.find(
      (q) =>
        q.schoolId === params.schoolId &&
        q.idempotencyKey === params.idempotencyKey,
    );
    if (existing) {
      return existing;
    }

    const entry: OfflineQueuedRequest = {
      id: `off_${params.idempotencyKey}`,
      idempotencyKey: params.idempotencyKey,
      actionType: params.actionType as OfflineAllowedAction,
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

  async flush(): Promise<{ confirmed: number; failed: number }> {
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
        } else {
          this.queue[i] = {
            ...item,
            state: OfflineRequestState.FAILED,
            attempts: item.attempts + 1,
            lastError: res.error ?? 'Backend rejected request',
          };
          failed += 1;
        }
      } catch (err) {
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

  async list(): Promise<readonly OfflineQueuedRequest[]> {
    await this.ensureLoaded();
    return [...this.queue];
  }
}
