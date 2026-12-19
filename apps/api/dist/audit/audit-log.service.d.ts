import { AuditAction, AuditLogInput, IAuditLogService } from '@driveflow/contracts';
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
export declare class InMemoryAuditLogService implements IAuditLogService {
    private readonly records;
    record(input: AuditLogInput): Promise<void>;
    listAll(): readonly StoredAuditRecord[];
    listBySchool(schoolId: string): readonly StoredAuditRecord[];
}
//# sourceMappingURL=audit-log.service.d.ts.map