import { EventEnvelope, EventProcessingStatus, IAuditLogService, IEventSchemaRegistry, IIdempotencyService, IOutboxService, PlatformOperationContext, PriorityClass, PublishEventInput, SchoolOperationContext } from '@driveflow/contracts';
export type OutboxEventHandler = (event: EventEnvelope) => Promise<void>;
export interface OutboxLaneConfig {
    readonly maxRetries: number;
    readonly baseRetryDelayMs: number;
}
/**
 * Durable transactional outbox with isolated priority lanes (CRITICAL, NORMAL, LOW),
 * schema validation, exponential backoff, dead-lettering, and authorized replay.
 */
export declare class TransactionalOutboxService implements IOutboxService {
    private readonly registry;
    private readonly idempotency;
    private readonly auditLog;
    private readonly laneConfigs;
    private readonly events;
    private readonly handlers;
    constructor(registry: IEventSchemaRegistry, idempotency: IIdempotencyService, auditLog: IAuditLogService, laneConfigs?: Record<PriorityClass, OutboxLaneConfig>);
    registerHandler(eventType: string, handler: OutboxEventHandler): void;
    enqueueInTransaction<TPayload>(_tx: unknown, input: PublishEventInput<TPayload>): Promise<EventEnvelope<TPayload>>;
    /**
     * Dedicated worker pool entry point per priority lane.
     * CRITICAL lane is never blocked or batched behind NORMAL or LOW traffic.
     */
    processLane(priority: PriorityClass, limit?: number, now?: Date): Promise<number>;
    replayDeadLetter(ctx: PlatformOperationContext | SchoolOperationContext, eventId: string): Promise<EventEnvelope>;
    getEvent(eventId: string): EventEnvelope | null;
    listByStatus(status: EventProcessingStatus): readonly EventEnvelope[];
}
//# sourceMappingURL=outbox.service.d.ts.map