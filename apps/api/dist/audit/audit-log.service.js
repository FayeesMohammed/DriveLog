import crypto from 'node:crypto';
import { redactValue } from '../logging/pii-safe-logger.js';
/**
 * Append-only audit logging service with automatic PII/secret scrubbing.
 * No update or delete methods are exposed.
 */
export class InMemoryAuditLogService {
    records = [];
    async record(input) {
        const safeBefore = input.beforeMetadata
            ? redactValue(input.beforeMetadata)
            : null;
        const safeAfter = input.afterMetadata
            ? redactValue(input.afterMetadata)
            : null;
        this.records.push(Object.freeze({
            id: `audit_${crypto.randomUUID()}`,
            actorUserId: input.ctx.actor.userId,
            actorIsSystem: input.ctx.actor.isSystem,
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            schoolId: input.ctx.schoolId,
            branchId: input.ctx.branchId ?? null,
            beforeMetadata: safeBefore,
            afterMetadata: safeAfter,
            correlationId: input.ctx.correlationId,
            source: input.ctx.source,
            reason: input.reason ?? null,
            createdAt: new Date().toISOString(),
        }));
    }
    listAll() {
        return [...this.records];
    }
    listBySchool(schoolId) {
        return this.records.filter((r) => r.schoolId === schoolId);
    }
}
//# sourceMappingURL=audit-log.service.js.map