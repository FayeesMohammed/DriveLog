import crypto from 'node:crypto';
import { AuditAction, EventProcessingStatus, PriorityClass, } from '@driveflow/contracts';
import { TenantAuthorizationError } from '../tenant/tenant-context.service.js';
const LANE_DEFAULTS = {
    [PriorityClass.CRITICAL]: { maxRetries: 5, baseRetryDelayMs: 500 },
    [PriorityClass.NORMAL]: { maxRetries: 4, baseRetryDelayMs: 5_000 },
    [PriorityClass.LOW]: { maxRetries: 3, baseRetryDelayMs: 30_000 },
};
/**
 * Durable transactional outbox with isolated priority lanes (CRITICAL, NORMAL, LOW),
 * schema validation, exponential backoff, dead-lettering, and authorized replay.
 */
export class TransactionalOutboxService {
    registry;
    idempotency;
    auditLog;
    laneConfigs;
    events = new Map();
    handlers = new Map();
    constructor(registry, idempotency, auditLog, laneConfigs = LANE_DEFAULTS) {
        this.registry = registry;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.laneConfigs = laneConfigs;
    }
    registerHandler(eventType, handler) {
        const list = this.handlers.get(eventType) ?? [];
        list.push(handler);
        this.handlers.set(eventType, list);
    }
    async enqueueInTransaction(_tx, input) {
        const version = input.schemaVersion ?? 1;
        const isPlatform = Boolean(input.isPlatformEvent);
        if (!isPlatform && !input.schoolId) {
            throw new TenantAuthorizationError('Non-platform outbox event must carry schoolId');
        }
        this.registry.validate(input.eventType, version, input.payload);
        const schema = this.registry.getSchema(input.eventType, version);
        const priority = input.priority ?? schema.priority;
        const envelope = {
            eventId: `evt_${crypto.randomUUID()}`,
            eventType: input.eventType,
            schemaVersion: version,
            schoolId: input.schoolId,
            branchId: input.branchId ?? null,
            isPlatformEvent: isPlatform,
            createdAt: new Date().toISOString(),
            correlationId: input.correlationId,
            idempotencyKey: input.idempotencyKey,
            priority,
            status: EventProcessingStatus.PENDING,
            retryCount: 0,
            nextRetryAt: null,
            deadLetteredAt: null,
            failureReason: null,
            producer: input.producer,
            payload: input.payload,
        };
        this.events.set(envelope.eventId, envelope);
        return envelope;
    }
    /**
     * Dedicated worker pool entry point per priority lane.
     * CRITICAL lane is never blocked or batched behind NORMAL or LOW traffic.
     */
    async processLane(priority, limit = 50, now = new Date()) {
        const due = [...this.events.values()]
            .filter((e) => e.priority === priority &&
            (e.status === EventProcessingStatus.PENDING ||
                (e.status === EventProcessingStatus.FAILED &&
                    (!e.nextRetryAt || new Date(e.nextRetryAt).getTime() <= now.getTime()))))
            .slice(0, limit);
        let processedCount = 0;
        for (const event of due) {
            this.events.set(event.eventId, {
                ...event,
                status: EventProcessingStatus.PROCESSING,
            });
            try {
                this.registry.validate(event.eventType, event.schemaVersion, event.payload);
                const eventHandlers = this.handlers.get(event.eventType) ?? [];
                const scopeSchool = event.schoolId ?? 'PLATFORM';
                await this.idempotency.executeIdempotent({
                    schoolId: scopeSchool,
                    operation: `outbox:${event.eventType}`,
                    key: event.idempotencyKey,
                    payload: event.payload,
                    handler: async () => {
                        for (const handler of eventHandlers) {
                            await handler(event);
                        }
                        return true;
                    },
                });
                this.events.set(event.eventId, {
                    ...event,
                    status: EventProcessingStatus.PROCESSED,
                    failureReason: null,
                });
                processedCount += 1;
            }
            catch (err) {
                const nextRetryCount = event.retryCount + 1;
                const laneCfg = this.laneConfigs[priority];
                const reason = err instanceof Error ? err.message : 'Unknown error';
                if (nextRetryCount >= laneCfg.maxRetries) {
                    this.events.set(event.eventId, {
                        ...event,
                        status: EventProcessingStatus.DEAD_LETTERED,
                        retryCount: nextRetryCount,
                        deadLetteredAt: now.toISOString(),
                        failureReason: reason,
                    });
                }
                else {
                    const backoffMs = laneCfg.baseRetryDelayMs * Math.pow(2, nextRetryCount - 1);
                    this.events.set(event.eventId, {
                        ...event,
                        status: EventProcessingStatus.FAILED,
                        retryCount: nextRetryCount,
                        nextRetryAt: new Date(now.getTime() + backoffMs).toISOString(),
                        failureReason: reason,
                    });
                }
            }
        }
        return processedCount;
    }
    async replayDeadLetter(ctx, eventId) {
        const event = this.events.get(eventId);
        if (!event) {
            throw new Error(`Outbox event ${eventId} not found`);
        }
        if (!ctx.isPlatformOperation && event.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Cannot replay outbox event belonging to another school');
        }
        const replayed = {
            ...event,
            status: EventProcessingStatus.PENDING,
            retryCount: 0,
            nextRetryAt: null,
            deadLetteredAt: null,
            failureReason: null,
        };
        this.events.set(eventId, replayed);
        await this.auditLog.record({
            ctx,
            action: AuditAction.EVENT_REPLAYED,
            entityType: 'OutboxEvent',
            entityId: eventId,
            afterMetadata: { priority: replayed.priority, eventType: replayed.eventType },
        });
        return replayed;
    }
    getEvent(eventId) {
        return this.events.get(eventId) ?? null;
    }
    listByStatus(status) {
        return [...this.events.values()].filter((e) => e.status === status);
    }
}
//# sourceMappingURL=outbox.service.js.map