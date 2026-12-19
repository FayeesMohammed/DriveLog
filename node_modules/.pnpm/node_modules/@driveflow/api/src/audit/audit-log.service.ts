import crypto from 'node:crypto';
import {
  AuditAction,
  AuditLogInput,
  IAuditLogService,
} from '@driveflow/contracts';
import { redactValue } from '../logging/pii-safe-logger.js';

export interface StoredAuditRecord {
  readonly id: string;
  readonly actorUserId: string;
  readonly actorIsSystem: boolean;
  readonly action: AuditAction;
  readonly entityType: string;
  readonly entityId: string;
  readonly schoolId: string | null;
  readonly branchId: string | null;
  readonly beforeMetadata: Record<string, unknown> | null;
  readonly afterMetadata: Record<string, unknown> | null;
  readonly correlationId: string;
  readonly source: string;
  readonly reason: string | null;
  readonly createdAt: string;
}

/**
 * Append-only audit logging service with automatic PII/secret scrubbing.
 * No update or delete methods are exposed.
 */
export class InMemoryAuditLogService implements IAuditLogService {
  private readonly records: StoredAuditRecord[] = [];

  async record(input: AuditLogInput): Promise<void> {
    const safeBefore = input.beforeMetadata
      ? (redactValue(input.beforeMetadata) as Record<string, unknown>)
      : null;
    const safeAfter = input.afterMetadata
      ? (redactValue(input.afterMetadata) as Record<string, unknown>)
      : null;

    this.records.push(
      Object.freeze({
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
      }),
    );
  }

  listAll(): readonly StoredAuditRecord[] {
    return [...this.records];
  }

  listBySchool(schoolId: string): readonly StoredAuditRecord[] {
    return this.records.filter((r) => r.schoolId === schoolId);
  }
}
