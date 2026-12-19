import { OperationContext, PlatformOperationContext, SchoolOperationContext } from './context.js';
import { BranchDto, CreateBranchInput, CreateSchoolInput, CreateSchoolResult, ExceptionalAccessGrantDto, GrantExceptionalAccessInput, SchoolDto, SchoolMembershipDto } from './dtos.js';
import { AuditAction, IdempotencyStatus, PriorityClass, SettingScope } from './enums.js';
import { EventEnvelope, EventSchemaDefinition, ReminderCancelPayload, ReminderSchedulePayload } from './events.js';
export interface ITenantContextResolver {
    resolveContext(params: {
        userId: string;
        requestedSchoolId?: string | null;
        requestedBranchId?: string | null;
        correlationId: string;
        idempotencyKey?: string;
    }): Promise<OperationContext>;
}
export interface ISchoolOnboardingService {
    createSchool(ctx: PlatformOperationContext, input: CreateSchoolInput): Promise<CreateSchoolResult>;
    activateSchool(ctx: PlatformOperationContext, schoolId: string): Promise<SchoolDto>;
    suspendSchool(ctx: PlatformOperationContext, schoolId: string, reason: string): Promise<SchoolDto>;
}
export interface IBranchService {
    createBranch(ctx: SchoolOperationContext, input: CreateBranchInput): Promise<BranchDto>;
    listBranches(ctx: SchoolOperationContext): Promise<readonly BranchDto[]>;
    getBranch(ctx: SchoolOperationContext, branchId: string): Promise<BranchDto | null>;
}
export interface IPlatformAdminService {
    grantExceptionalAccess(ctx: PlatformOperationContext, input: GrantExceptionalAccessInput): Promise<ExceptionalAccessGrantDto>;
    revokeExceptionalAccess(ctx: PlatformOperationContext, grantId: string, reason: string): Promise<ExceptionalAccessGrantDto>;
    hasActiveExceptionalAccess(platformAdminId: string, schoolId: string, requiredScope: string): Promise<boolean>;
}
export interface UploadFileInput {
    readonly schoolId: string;
    readonly branchId?: string | null;
    readonly originalFilename: string;
    readonly declaredContentType: string;
    readonly content: Uint8Array;
    readonly uploadedByUserId: string;
}
export interface StoredFileMetadata {
    readonly fileId: string;
    readonly schoolId: string;
    readonly storageKey: string;
    readonly detectedContentType: string;
    readonly sizeBytes: number;
    readonly scanStatus: 'CLEAN' | 'PENDING' | 'QUARANTINED';
    readonly createdAt: string;
}
export interface SignedUrlResult {
    readonly url: string;
    readonly expiresAt: string;
}
export interface IFileStorageService {
    uploadPrivateFile(ctx: SchoolOperationContext, input: UploadFileInput): Promise<StoredFileMetadata>;
    getSignedDownloadUrl(ctx: SchoolOperationContext, fileId: string, ttlSeconds?: number): Promise<SignedUrlResult>;
    deletePrivateFile(ctx: SchoolOperationContext, fileId: string, reason: string): Promise<void>;
}
export interface IdempotencyRecord<TResponse = unknown> {
    readonly schoolId: string;
    readonly operation: string;
    readonly key: string;
    readonly requestFingerprint: string;
    readonly status: IdempotencyStatus;
    readonly response: TResponse | null;
    readonly expiresAt: string;
    readonly createdAt: string;
}
export interface IIdempotencyService {
    executeIdempotent<TResponse>(params: {
        schoolId: string;
        operation: string;
        key: string;
        payload: unknown;
        ttlSeconds?: number;
        handler: () => Promise<TResponse>;
    }): Promise<{
        replayed: boolean;
        response: TResponse;
    }>;
}
export interface IEventSchemaRegistry {
    register(schema: EventSchemaDefinition): void;
    getSchema(eventType: string, version?: number): EventSchemaDefinition | null;
    validate(eventType: string, version: number, payload: Record<string, unknown>): void;
    listAll(): readonly EventSchemaDefinition[];
}
export interface PublishEventInput<TPayload = Record<string, unknown>> {
    readonly eventType: string;
    readonly schemaVersion?: number;
    readonly schoolId: string | null;
    readonly branchId?: string | null;
    readonly isPlatformEvent?: boolean;
    readonly correlationId: string;
    readonly idempotencyKey: string;
    readonly priority?: PriorityClass;
    readonly producer: string;
    readonly payload: TPayload;
}
export interface IOutboxService {
    enqueueInTransaction<TPayload>(tx: unknown, input: PublishEventInput<TPayload>): Promise<EventEnvelope<TPayload>>;
    processLane(priority: PriorityClass, limit?: number): Promise<number>;
    replayDeadLetter(ctx: PlatformOperationContext | SchoolOperationContext, eventId: string): Promise<EventEnvelope>;
}
export interface ScheduleJobInput {
    readonly jobKey: string;
    readonly jobType: string;
    readonly schoolId: string | null;
    readonly branchId?: string | null;
    readonly timezone: string;
    readonly runAtUtc: string;
    readonly cronExpression?: string | null;
    readonly correlationId: string;
    readonly payload: Record<string, unknown>;
}
export interface ISchedulerService {
    scheduleJob(input: ScheduleJobInput): Promise<{
        jobKey: string;
        scheduledForUtc: string;
    }>;
    cancelJob(jobKey: string, schoolId: string | null): Promise<boolean>;
    runDueJobs(nowUtc?: Date): Promise<number>;
    scheduleReminder(ctx: SchoolOperationContext, payload: ReminderSchedulePayload): Promise<{
        reminderKey: string;
    }>;
    cancelReminder(ctx: SchoolOperationContext, payload: ReminderCancelPayload): Promise<boolean>;
}
export interface AuditLogInput {
    readonly ctx: OperationContext;
    readonly action: AuditAction;
    readonly entityType: string;
    readonly entityId: string;
    readonly beforeMetadata?: Record<string, unknown> | null;
    readonly afterMetadata?: Record<string, unknown> | null;
    readonly reason?: string | null;
}
export interface IAuditLogService {
    record(input: AuditLogInput): Promise<void>;
}
export interface ISettingsService {
    getEffectiveSetting<T = unknown>(params: {
        key: string;
        schoolId?: string | null;
        branchId?: string | null;
    }): Promise<{
        value: T | null;
        resolvedScope: SettingScope | null;
    }>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 2)
 */
export interface IPermissionResolverPort {
    resolveEffectivePermissions(params: {
        userId: string;
        membership: SchoolMembershipDto | null;
    }): Promise<readonly string[]>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 17)
 */
export interface INotificationDeliveryPort {
    deliverReminder(params: {
        schoolId: string;
        branchId: string | null;
        reminderKey: string;
        recipientRef: string;
        notificationType: string;
        payloadRef: string;
        correlationId: string;
    }): Promise<{
        accepted: boolean;
        deliveryTrackingId: string;
    }>;
}
//# sourceMappingURL=ports.d.ts.map