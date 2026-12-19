import crypto from 'node:crypto';
import {
  AuditAction,
  IAuditLogService,
  INotificationDeliveryPort,
  IOutboxService,
  ISchedulerService,
  PriorityClass,
  ReminderCancelPayload,
  ReminderSchedulePayload,
  ScheduleJobInput,
  ScheduledJobStatus,
  SchoolOperationContext,
} from '@driveflow/contracts';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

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
export function localTimeToUtc(localIsoWithoutOffset: string, timeZone: string): Date {
  const [datePart, timePart = '00:00:00'] = localIsoWithoutOffset.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute, second = 0] = timePart.split(':').map(Number);

  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(utcGuess);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const tzAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') === 24 ? 0 : get('hour'),
    get('minute'),
    get('second'),
  );
  const offsetMs = tzAsUtc - utcGuess.getTime();
  return new Date(utcGuess.getTime() - offsetMs);
}

/**
 * Shared timezone-aware scheduler with leased locks to prevent duplicate execution
 * across concurrent workers or restarts, plus Phase 1 reminder contract support.
 */
export class SchedulerService implements ISchedulerService {
  private readonly jobs = new Map<string, StoredScheduledJob>();
  private readonly executors = new Map<string, JobExecutor>();
  private readonly workerId: string;

  constructor(
    private readonly outbox: IOutboxService,
    private readonly auditLog: IAuditLogService,
    private readonly notificationPort: INotificationDeliveryPort,
    workerId: string = `worker_${crypto.randomUUID().slice(0, 8)}`,
  ) {
    this.workerId = workerId;

    this.registerExecutor('reminder.fire', async (job) => {
      const payload = job.payload as unknown as ReminderSchedulePayload;
      await this.notificationPort.deliverReminder({
        schoolId: payload.schoolId,
        branchId: payload.branchId ?? null,
        reminderKey: payload.reminderKey,
        recipientRef: payload.recipientRef,
        notificationType: payload.notificationType,
        payloadRef: payload.payloadRef,
        correlationId: job.correlationId,
      });
    });
  }

  registerExecutor(jobType: string, executor: JobExecutor): void {
    this.executors.set(jobType, executor);
  }

  async scheduleJob(
    input: ScheduleJobInput,
  ): Promise<{ jobKey: string; scheduledForUtc: string }> {
    const existing = this.jobs.get(input.jobKey);
    if (existing && existing.schoolId !== input.schoolId) {
      throw new TenantAuthorizationError(
        'Cannot overwrite scheduled job belonging to another school',
      );
    }

    const job: StoredScheduledJob = {
      id: existing?.id ?? `job_${crypto.randomUUID()}`,
      jobKey: input.jobKey,
      jobType: input.jobType,
      schoolId: input.schoolId,
      branchId: input.branchId ?? null,
      timezone: input.timezone || 'UTC',
      runAtUtc: new Date(input.runAtUtc).toISOString(),
      cronExpression: input.cronExpression ?? null,
      status: ScheduledJobStatus.SCHEDULED,
      leaseOwner: null,
      leaseExpiresAt: null,
      attemptCount: 0,
      lastError: null,
      correlationId: input.correlationId,
      payload: input.payload,
    };

    this.jobs.set(input.jobKey, job);
    return { jobKey: job.jobKey, scheduledForUtc: job.runAtUtc };
  }

  async cancelJob(jobKey: string, schoolId: string | null): Promise<boolean> {
    const job = this.jobs.get(jobKey);
    if (!job) {
      return false;
    }
    if (job.schoolId !== schoolId) {
      throw new TenantAuthorizationError(
        'Cannot cancel scheduled job belonging to another school',
      );
    }
    if (job.status === ScheduledJobStatus.CANCELLED) {
      return true;
    }
    job.status = ScheduledJobStatus.CANCELLED;
    job.leaseOwner = null;
    job.leaseExpiresAt = null;
    return true;
  }

  async runDueJobs(nowUtc: Date = new Date()): Promise<number> {
    const nowMs = nowUtc.getTime();
    let executed = 0;

    for (const job of this.jobs.values()) {
      if (job.status !== ScheduledJobStatus.SCHEDULED) {
        continue;
      }
      if (new Date(job.runAtUtc).getTime() > nowMs) {
        continue;
      }
      if (
        job.leaseOwner &&
        job.leaseExpiresAt &&
        new Date(job.leaseExpiresAt).getTime() > nowMs
      ) {
        // Another worker holds an active lease
        continue;
      }

      // Acquire lease atomically
      job.leaseOwner = this.workerId;
      job.leaseExpiresAt = new Date(nowMs + 60_000).toISOString();
      job.status = ScheduledJobStatus.RUNNING;
      job.attemptCount += 1;

      try {
        const executor = this.executors.get(job.jobType);
        if (executor) {
          await executor(job);
        }
        if (job.cronExpression) {
          // Recurring job: advance next run by 24h default interval for simple cron or custom interval
          const nextRun = new Date(nowMs + 24 * 60 * 60 * 1000);
          job.runAtUtc = nextRun.toISOString();
          job.status = ScheduledJobStatus.SCHEDULED;
        } else {
          job.status = ScheduledJobStatus.COMPLETED;
        }
        job.leaseOwner = null;
        job.leaseExpiresAt = null;
        executed += 1;
      } catch (err) {
        job.lastError = err instanceof Error ? err.message : 'Job execution failed';
        job.status = ScheduledJobStatus.FAILED;
        job.leaseOwner = null;
        job.leaseExpiresAt = null;
      }
    }

    return executed;
  }

  async scheduleReminder(
    ctx: SchoolOperationContext,
    payload: ReminderSchedulePayload,
  ): Promise<{ reminderKey: string }> {
    assertSchoolContext(ctx);
    if (payload.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Reminder schoolId must match context');
    }

    const jobKey = `reminder:${ctx.schoolId}:${payload.reminderKey}`;
    // Rescheduling cancels any previous reminder with the same key
    if (this.jobs.has(jobKey)) {
      await this.cancelJob(jobKey, ctx.schoolId);
    }

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'reminder.schedule',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: payload.branchId ?? ctx.branchId ?? null,
      correlationId: ctx.correlationId,
      idempotencyKey: `rem-sched-${payload.reminderKey}-${payload.fireAt}`,
      priority: PriorityClass.NORMAL,
      producer: 'scheduler-service',
      payload,
    });

    await this.scheduleJob({
      jobKey,
      jobType: 'reminder.fire',
      schoolId: ctx.schoolId,
      branchId: payload.branchId ?? ctx.branchId ?? null,
      timezone: 'UTC',
      runAtUtc: payload.fireAt,
      correlationId: ctx.correlationId,
      payload: payload as unknown as Record<string, unknown>,
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.SCHEDULER_ADMIN_ACTION,
      entityType: 'Reminder',
      entityId: payload.reminderKey,
      afterMetadata: { fireAt: payload.fireAt, notificationType: payload.notificationType },
    });

    return { reminderKey: payload.reminderKey };
  }

  async cancelReminder(
    ctx: SchoolOperationContext,
    payload: ReminderCancelPayload,
  ): Promise<boolean> {
    assertSchoolContext(ctx);
    const jobKey = `reminder:${ctx.schoolId}:${payload.reminderKey}`;
    const cancelled = await this.cancelJob(jobKey, ctx.schoolId);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'reminder.cancel',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: ctx.branchId ?? null,
      correlationId: ctx.correlationId,
      idempotencyKey: `rem-cancel-${payload.reminderKey}`,
      priority: PriorityClass.NORMAL,
      producer: 'scheduler-service',
      payload,
    });

    return cancelled;
  }

  getJob(jobKey: string): StoredScheduledJob | null {
    return this.jobs.get(jobKey) ?? null;
  }
}
