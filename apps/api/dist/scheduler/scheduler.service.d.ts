import { IAuditLogService, INotificationDeliveryPort, IOutboxService, ISchedulerService, ReminderCancelPayload, ReminderSchedulePayload, ScheduleJobInput, ScheduledJobStatus, SchoolOperationContext } from '@driveflow/contracts';
export interface StoredScheduledJob {
    id: string;
    jobKey: string;
    jobType: string;
    schoolId: string | null;
    branchId: string | null;
    timezone: string;
    runAtUtc: string;
    cronExpression: string | null;
    status: ScheduledJobStatus;
    leaseOwner: string | null;
    leaseExpiresAt: string | null;
    attemptCount: number;
    lastError: string | null;
    correlationId: string;
    payload: Record<string, unknown>;
}
export type JobExecutor = (job: StoredScheduledJob) => Promise<void>;
/**
 * Compute UTC Date from a local wall-clock time (YYYY-MM-DDTHH:mm:ss) in an IANA timezone,
 * handling Daylight Saving Time transitions without assuming server local timezone.
 */
export declare function localTimeToUtc(localIsoWithoutOffset: string, timeZone: string): Date;
/**
 * Shared timezone-aware scheduler with leased locks to prevent duplicate execution
 * across concurrent workers or restarts, plus Phase 1 reminder contract support.
 */
export declare class SchedulerService implements ISchedulerService {
    private readonly outbox;
    private readonly auditLog;
    private readonly notificationPort;
    private readonly jobs;
    private readonly executors;
    private readonly workerId;
    constructor(outbox: IOutboxService, auditLog: IAuditLogService, notificationPort: INotificationDeliveryPort, workerId?: string);
    registerExecutor(jobType: string, executor: JobExecutor): void;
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
    getJob(jobKey: string): StoredScheduledJob | null;
}
//# sourceMappingURL=scheduler.service.d.ts.map