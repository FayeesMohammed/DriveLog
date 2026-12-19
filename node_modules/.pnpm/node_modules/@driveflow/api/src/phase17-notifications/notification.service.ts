import crypto from 'node:crypto';
import {
  BookingDto,
  BookingStatus,
  GuardianLinkFlag,
  IAuditLogService,
  IChannelProviderAdapter,
  IGuardianLinkLookupPort,
  IInvitationDeliveryPort,
  INotificationDeliveryPort,
  IOtpDeliveryPort,
  IOutboxService,
  NotificationCategory,
  NotificationChannel,
  NotificationDeliveryAttemptDto,
  NotificationDeliveryStatus,
  NotificationDto,
  NotificationPreferenceDto,
  NotificationPriority,
  NotificationReadStatus,
  NotificationTemplateDto,
  PriorityClass,
  ScheduledReminderJobDto,
  ScheduledReminderJobStatus,
  SchoolOperationContext,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class NotificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotificationError';
  }
}

export class SandboxChannelAdapter implements IChannelProviderAdapter {
  readonly sentMessages: Array<{
    schoolId: string;
    recipientAddress: string;
    subject: string;
    body: string;
    priority: NotificationPriority;
  }> = [];

  constructor(
    readonly channel: NotificationChannel,
    readonly providerName: string,
    private readonly shouldFail = false,
  ) {}

  async send(params: {
    schoolId: string;
    recipientAddress: string;
    subject: string;
    body: string;
    priority: NotificationPriority;
    idempotencyKey: string;
  }): Promise<{
    success: boolean;
    providerMessageId?: string;
    errorCode?: string;
    errorMessage?: string;
  }> {
    if (this.shouldFail) {
      return {
        success: false,
        errorCode: 'PROVIDER_TIMEOUT',
        errorMessage: `${this.providerName} sandbox simulated failure`,
      };
    }
    this.sentMessages.push({
      schoolId: params.schoolId,
      recipientAddress: params.recipientAddress,
      subject: params.subject,
      body: params.body,
      priority: params.priority,
    });
    return {
      success: true,
      providerMessageId: `msg_${this.channel.toLowerCase()}_${crypto.randomUUID()}`,
    };
  }
}

function maskAddress(addr: string | null | undefined): string | null {
  if (!addr) return null;
  if (addr.includes('@')) {
    const [local, domain] = addr.split('@');
    return `${local.slice(0, 2)}***@${domain}`;
  }
  if (addr.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, addr.length - 4))}${addr.slice(-4)}`;
}

function sanitizeDeepLink(url: string | null | undefined): string | null {
  if (!url) return null;
  if (!url.startsWith('/') || url.startsWith('//')) {
    return null;
  }
  return url;
}

export class Phase17NotificationService
  implements INotificationDeliveryPort, IOtpDeliveryPort, IInvitationDeliveryPort
{
  private readonly templates = new Map<string, NotificationTemplateDto>();
  private readonly preferences = new Map<string, NotificationPreferenceDto>();
  private readonly notifications = new Map<string, NotificationDto>();
  private readonly idempotencyKeys = new Map<string, NotificationDto>();
  private readonly deliveryAttempts = new Map<string, NotificationDeliveryAttemptDto>();
  private readonly reminderJobs = new Map<string, ScheduledReminderJobDto>();
  private readonly adapters = new Map<NotificationChannel, IChannelProviderAdapter>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly settingsService: SchoolSettingsService,
    private readonly guardianLinks: IGuardianLinkLookupPort,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
    adapters?: readonly IChannelProviderAdapter[],
  ) {
    const defaults: IChannelProviderAdapter[] = [
      new SandboxChannelAdapter(NotificationChannel.IN_APP, 'in-app-inbox'),
      new SandboxChannelAdapter(NotificationChannel.EMAIL, 'sandbox-smtp'),
      new SandboxChannelAdapter(NotificationChannel.SMS, 'sandbox-sms'),
      new SandboxChannelAdapter(NotificationChannel.WHATSAPP, 'sandbox-whatsapp'),
    ];
    for (const a of adapters ?? defaults) {
      this.adapters.set(a.channel, a);
    }
    this.seedStarterTemplates();
  }

  registerAdapter(adapter: IChannelProviderAdapter): void {
    this.adapters.set(adapter.channel, adapter);
  }

  private seedStarterTemplates(): void {
    const starters: Array<{
      eventKey: string;
      priority: NotificationPriority;
      subject: string;
      body: string;
      deepLink: string;
      vars: string[];
    }> = [
      {
        eventKey: 'LESSON_REMINDER',
        priority: NotificationPriority.NORMAL,
        subject: 'Lesson Reminder: {{startTime}}',
        body: 'You have a driving lesson scheduled at {{startTime}} (Pickup: {{pickupLocation}}).',
        deepLink: '/bookings/{{bookingId}}',
        vars: ['bookingId', 'startTime', 'pickupLocation'],
      },
      {
        eventKey: 'LL_EXPIRY_WARNING',
        priority: NotificationPriority.HIGH,
        subject: 'Learner Licence Expiring in {{leadDays}} days',
        body: 'Your Learner Licence {{llNumber}} expires on {{validUntil}}.',
        deepLink: '/licence/ll/{{llValidityRecordId}}',
        vars: ['llValidityRecordId', 'llNumber', 'validUntil', 'leadDays'],
      },
      {
        eventKey: 'LL_EXPIRED',
        priority: NotificationPriority.HIGH,
        subject: 'Learner Licence Expired',
        body: 'Your Learner Licence {{llNumber}} has expired. DL test booking is blocked until renewed.',
        deepLink: '/licence/ll/{{llValidityRecordId}}',
        vars: ['llValidityRecordId', 'llNumber'],
      },
      {
        eventKey: 'DL_WAIT_PERIOD_COMPLETE',
        priority: NotificationPriority.NORMAL,
        subject: '30-Day DL Wait Period Complete',
        body: 'Your minimum wait period is complete. You are now eligible to advance to DL test readiness.',
        deepLink: '/licence/dl',
        vars: ['llValidityRecordId'],
      },
      {
        eventKey: 'POST_PASS_WORKFLOW_TRIGGERED',
        priority: NotificationPriority.NORMAL,
        subject: 'Congratulations on Passing!',
        body: 'Well done! {{reviewSection}} {{nextCourseSection}}',
        deepLink: '/progress',
        vars: ['reviewSection', 'nextCourseSection'],
      },
      {
        eventKey: 'VEHICLE_BREAKDOWN',
        priority: NotificationPriority.URGENT,
        subject: 'URGENT: Vehicle Breakdown ({{registrationNumber}})',
        body: 'Vehicle {{registrationNumber}} reported a breakdown: {{description}}. Reassign impacted bookings.',
        deepLink: '/fleet/vehicles/{{vehicleId}}',
        vars: ['vehicleId', 'registrationNumber', 'description'],
      },
      {
        eventKey: 'INSTRUCTOR_UNAVAILABLE_URGENT',
        priority: NotificationPriority.URGENT,
        subject: 'URGENT: Instructor Unavailable Today',
        body: 'Instructor {{instructorId}} marked unavailable today ({{reason}}). Reassign bookings.',
        deepLink: '/scheduling/disruptions',
        vars: ['instructorId', 'reason'],
      },
      {
        eventKey: 'SOS_INCIDENT_CREATED',
        priority: NotificationPriority.URGENT,
        subject: 'SOS EMERGENCY ALERT',
        body: 'SOS triggered ({{category}}): {{notes}}',
        deepLink: '/sessions/sos/{{incidentId}}',
        vars: ['incidentId', 'category', 'notes'],
      },
    ];

    const now = new Date().toISOString();
    for (const s of starters) {
      const tpl: NotificationTemplateDto = {
        id: `ntpl_sys_${s.eventKey}`,
        schoolId: null,
        eventKey: s.eventKey,
        channel: NotificationChannel.IN_APP,
        locale: 'en',
        priority: s.priority,
        subjectTemplate: s.subject,
        bodyTemplate: s.body,
        allowedVariables: s.vars,
        actionLabel: 'View',
        deepLinkPattern: s.deepLink,
        isActive: true,
        version: 1,
        updatedById: 'system',
        updatedAtUtc: now,
      };
      this.templates.set(`SYSTEM::${s.eventKey}::IN_APP::en`, tpl);
    }
  }

  async deliverReminder(params: {
    schoolId: string;
    branchId: string | null;
    reminderKey: string;
    recipientRef: string;
    notificationType: string;
    payloadRef: string;
    correlationId: string;
  }): Promise<{ accepted: boolean; deliveryTrackingId: string }> {
    const notif = await this.dispatchNotification({
      schoolId: params.schoolId,
      branchId: params.branchId,
      recipientUserId: params.recipientRef,
      recipientRole: 'STUDENT',
      eventKey: params.notificationType,
      category: NotificationCategory.LESSONS,
      priority: NotificationPriority.NORMAL,
      title: `Reminder: ${params.notificationType}`,
      body: `Scheduled reminder (${params.payloadRef})`,
      channels: [NotificationChannel.IN_APP],
      idempotencyKey: `port-rem-${params.reminderKey}`,
      correlationId: params.correlationId,
    });
    return { accepted: true, deliveryTrackingId: notif.notification.id };
  }

  async sendOtp(params: {
    schoolId: string;
    identifier: string;
    code: string;
    purpose: string;
    correlationId: string;
  }): Promise<{ accepted: boolean }> {
    const sms = this.adapters.get(NotificationChannel.SMS);
    if (!sms) return { accepted: false };
    const res = await sms.send({
      schoolId: params.schoolId,
      recipientAddress: params.identifier,
      subject: 'DriveFlow Verification Code',
      body: `Your verification code for ${params.purpose} is ${params.code}.`,
      priority: NotificationPriority.HIGH,
      idempotencyKey: `otp-${params.schoolId}-${params.identifier}-${params.purpose}-${Date.now()}`,
    });
    return { accepted: res.success };
  }

  async sendInvitation(params: {
    schoolId: string;
    recipientIdentifier: string;
    invitationToken: string;
    roleSummary: string;
    correlationId: string;
  }): Promise<{ accepted: boolean }> {
    const channel = params.recipientIdentifier.includes('@')
      ? NotificationChannel.EMAIL
      : NotificationChannel.SMS;
    const adapter = this.adapters.get(channel);
    if (!adapter) return { accepted: false };
    const res = await adapter.send({
      schoolId: params.schoolId,
      recipientAddress: params.recipientIdentifier,
      subject: 'DriveFlow Account Invitation',
      body: `You are invited as ${params.roleSummary}. Token: ${params.invitationToken}`,
      priority: NotificationPriority.NORMAL,
      idempotencyKey: `inv-${params.schoolId}-${params.invitationToken}`,
    });
    return { accepted: res.success };
  }

  async upsertTemplate(
    ctx: SchoolOperationContext,
    input: {
      eventKey: string;
      channel: NotificationChannel;
      locale?: string;
      priority: NotificationPriority;
      subjectTemplate: string;
      bodyTemplate: string;
      allowedVariables?: readonly string[];
      deepLinkPattern?: string | null;
    },
  ): Promise<NotificationTemplateDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_NOTIFICATION_TEMPLATES');

    const locale = input.locale ?? 'en';
    const key = `${ctx.schoolId}::${input.eventKey}::${input.channel}::${locale}`;
    const existing = this.templates.get(key);
    const tpl: NotificationTemplateDto = {
      id: `ntpl_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      eventKey: input.eventKey,
      channel: input.channel,
      locale,
      priority: input.priority,
      subjectTemplate: input.subjectTemplate,
      bodyTemplate: input.bodyTemplate,
      allowedVariables: [...(input.allowedVariables ?? [])],
      actionLabel: 'Open',
      deepLinkPattern: sanitizeDeepLink(input.deepLinkPattern),
      isActive: true,
      version: (existing?.version ?? 0) + 1,
      updatedById: ctx.actor.userId,
      updatedAtUtc: new Date().toISOString(),
    };
    this.templates.set(key, tpl);
    return tpl;
  }

  async updatePreference(
    ctx: SchoolOperationContext,
    input: {
      eventCategory: NotificationCategory;
      inAppEnabled: boolean;
      emailEnabled: boolean;
      smsEnabled: boolean;
      whatsappEnabled: boolean;
      quietHoursStart?: string | null;
      quietHoursEnd?: string | null;
    },
  ): Promise<NotificationPreferenceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES');

    const key = `${ctx.schoolId}::${ctx.actor.userId}::${input.eventCategory}`;
    const pref: NotificationPreferenceDto = {
      id: this.preferences.get(key)?.id ?? `npref_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      userId: ctx.actor.userId,
      eventCategory: input.eventCategory,
      inAppEnabled: input.inAppEnabled,
      emailEnabled: input.emailEnabled,
      smsEnabled: input.smsEnabled,
      whatsappEnabled: input.whatsappEnabled,
      quietHoursStart: input.quietHoursStart ?? null,
      quietHoursEnd: input.quietHoursEnd ?? null,
    };
    this.preferences.set(key, pref);
    return pref;
  }

  async dispatchNotification(input: {
    schoolId: string;
    branchId?: string | null;
    recipientUserId: string;
    recipientRole: 'STAFF' | 'INSTRUCTOR' | 'STUDENT' | 'GUARDIAN' | string;
    relatedStudentId?: string | null;
    eventKey: string;
    category: NotificationCategory;
    priority: NotificationPriority;
    title: string;
    body: string;
    payloadJson?: Record<string, unknown>;
    deepLinkUrl?: string | null;
    channels: readonly NotificationChannel[];
    contactAddresses?: Partial<Record<NotificationChannel, string>>;
    idempotencyKey: string;
    correlationId?: string;
    isQuietHoursNow?: boolean;
  }): Promise<{
    notification: NotificationDto;
    deliveries: NotificationDeliveryAttemptDto[];
    blockedByGuardianConsent: boolean;
  }> {
    const existing = this.idempotencyKeys.get(input.idempotencyKey);
    if (existing) {
      const existingDeliveries = [...this.deliveryAttempts.values()].filter(
        (d) => d.notificationId === existing.id,
      );
      return {
        notification: existing,
        deliveries: existingDeliveries,
        blockedByGuardianConsent: false,
      };
    }

    // Strict Phase 6 Guardian canReceiveUpdates check
    if (input.recipientRole === 'GUARDIAN' && input.relatedStudentId) {
      const links = await this.guardianLinks.getLinkedStudents({
        schoolId: input.schoolId,
        guardianUserId: input.recipientUserId,
      });
      const link = links.find((l) => l.studentId === input.relatedStudentId);
      if (
        !link ||
        !link.enabled ||
        !link.flags.includes(GuardianLinkFlag.RECEIVE_NOTIFICATIONS)
      ) {
        const skippedNotif: NotificationDto = {
          id: `ntf_blocked_${crypto.randomUUID()}`,
          schoolId: input.schoolId,
          branchId: input.branchId ?? null,
          recipientUserId: input.recipientUserId,
          recipientRole: input.recipientRole,
          eventKey: input.eventKey,
          category: input.category,
          priority: input.priority,
          title: input.title,
          body: input.body,
          payloadJson: input.payloadJson ?? {},
          deepLinkUrl: sanitizeDeepLink(input.deepLinkUrl),
          readStatus: NotificationReadStatus.READ,
          readAtUtc: new Date().toISOString(),
          dismissedAtUtc: null,
          idempotencyKey: input.idempotencyKey,
          createdAtUtc: new Date().toISOString(),
        };
        return {
          notification: skippedNotif,
          deliveries: [],
          blockedByGuardianConsent: true,
        };
      }
    }

    const now = new Date().toISOString();
    const notification: NotificationDto = {
      id: `ntf_${crypto.randomUUID()}`,
      schoolId: input.schoolId,
      branchId: input.branchId ?? null,
      recipientUserId: input.recipientUserId,
      recipientRole: input.recipientRole,
      eventKey: input.eventKey,
      category: input.category,
      priority: input.priority,
      title: input.title,
      body: input.body,
      payloadJson: input.payloadJson ?? {},
      deepLinkUrl: sanitizeDeepLink(input.deepLinkUrl),
      readStatus: NotificationReadStatus.UNREAD,
      readAtUtc: null,
      dismissedAtUtc: null,
      idempotencyKey: input.idempotencyKey,
      createdAtUtc: now,
    };
    this.notifications.set(notification.id, notification);
    this.idempotencyKeys.set(input.idempotencyKey, notification);

    const pref = this.preferences.get(
      `${input.schoolId}::${input.recipientUserId}::${input.category}`,
    );
    const bypassQuietHours = input.priority === NotificationPriority.URGENT;

    const deliveries: NotificationDeliveryAttemptDto[] = [];
    for (const ch of input.channels) {
      const adapter = this.adapters.get(ch);
      const isChannelEnabled =
        ch === NotificationChannel.IN_APP
          ? (pref?.inAppEnabled ?? true)
          : ch === NotificationChannel.EMAIL
            ? (pref?.emailEnabled ?? true)
            : ch === NotificationChannel.SMS
              ? (pref?.smsEnabled ?? true)
              : (pref?.whatsappEnabled ?? true);

      if (!isChannelEnabled && !bypassQuietHours) {
        const skipped: NotificationDeliveryAttemptDto = {
          id: `nda_${crypto.randomUUID()}`,
          schoolId: input.schoolId,
          notificationId: notification.id,
          channel: ch,
          providerName: adapter?.providerName ?? 'none',
          providerMessageId: null,
          recipientAddressMasked: null,
          deliveryStatus: NotificationDeliveryStatus.SKIPPED_OPT_OUT,
          attemptCount: 0,
          lastErrorCode: null,
          lastErrorMessage: null,
          sentAtUtc: null,
          deliveredAtUtc: null,
          failedAtUtc: null,
        };
        this.deliveryAttempts.set(skipped.id, skipped);
        deliveries.push(skipped);
        continue;
      }

      if (input.isQuietHoursNow && !bypassQuietHours && ch !== NotificationChannel.IN_APP) {
        const deferred: NotificationDeliveryAttemptDto = {
          id: `nda_${crypto.randomUUID()}`,
          schoolId: input.schoolId,
          notificationId: notification.id,
          channel: ch,
          providerName: adapter?.providerName ?? 'none',
          providerMessageId: null,
          recipientAddressMasked: maskAddress(input.contactAddresses?.[ch]),
          deliveryStatus: NotificationDeliveryStatus.QUEUED,
          attemptCount: 0,
          lastErrorCode: null,
          lastErrorMessage: null,
          sentAtUtc: null,
          deliveredAtUtc: null,
          failedAtUtc: null,
        };
        this.deliveryAttempts.set(deferred.id, deferred);
        deliveries.push(deferred);
        continue;
      }

      const address =
        ch === NotificationChannel.IN_APP
          ? input.recipientUserId
          : input.contactAddresses?.[ch];

      if (!address) {
        const noContact: NotificationDeliveryAttemptDto = {
          id: `nda_${crypto.randomUUID()}`,
          schoolId: input.schoolId,
          notificationId: notification.id,
          channel: ch,
          providerName: adapter?.providerName ?? 'none',
          providerMessageId: null,
          recipientAddressMasked: null,
          deliveryStatus: NotificationDeliveryStatus.SKIPPED_NO_CONTACT,
          attemptCount: 0,
          lastErrorCode: null,
          lastErrorMessage: null,
          sentAtUtc: null,
          deliveredAtUtc: null,
          failedAtUtc: null,
        };
        this.deliveryAttempts.set(noContact.id, noContact);
        deliveries.push(noContact);
        continue;
      }

      const res = adapter
        ? await adapter.send({
            schoolId: input.schoolId,
            recipientAddress: address,
            subject: input.title,
            body: input.body,
            priority: input.priority,
            idempotencyKey: `${input.idempotencyKey}::${ch}`,
          })
        : { success: false, errorCode: 'NO_ADAPTER', errorMessage: 'Missing adapter' };

      const attempt: NotificationDeliveryAttemptDto = {
        id: `nda_${crypto.randomUUID()}`,
        schoolId: input.schoolId,
        notificationId: notification.id,
        channel: ch,
        providerName: adapter?.providerName ?? 'none',
        providerMessageId: res.providerMessageId ?? null,
        recipientAddressMasked: maskAddress(address),
        deliveryStatus: res.success
          ? NotificationDeliveryStatus.DELIVERED
          : NotificationDeliveryStatus.FAILED,
        attemptCount: 1,
        lastErrorCode: res.errorCode ?? null,
        lastErrorMessage: res.errorMessage ?? null,
        sentAtUtc: res.success ? now : null,
        deliveredAtUtc: res.success ? now : null,
        failedAtUtc: res.success ? null : now,
      };
      this.deliveryAttempts.set(attempt.id, attempt);
      deliveries.push(attempt);

      if (!res.success) {
        await this.outbox.enqueueInTransaction(null, {
          eventType: 'NOTIFICATION_DELIVERY_FAILED',
          schemaVersion: 1,
          schoolId: input.schoolId,
          branchId: input.branchId ?? undefined,
          correlationId: input.correlationId ?? 'phase17',
          idempotencyKey: `ndf-${attempt.id}`,
          priority: PriorityClass.CRITICAL,
          producer: 'phase17-notification-service',
          payload: {
            schoolId: input.schoolId,
            deliveryAttemptId: attempt.id,
            channel: ch,
            errorCode: res.errorCode ?? 'FAILED',
          },
        });
      }
    }

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'NOTIFICATION_DISPATCHED',
      schemaVersion: 1,
      schoolId: input.schoolId,
      branchId: input.branchId ?? undefined,
      correlationId: input.correlationId ?? 'phase17',
      idempotencyKey: `ndisp-${notification.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase17-notification-service',
      payload: {
        schoolId: input.schoolId,
        notificationId: notification.id,
        eventKey: notification.eventKey,
        priority: notification.priority,
      },
    });

    return { notification, deliveries, blockedByGuardianConsent: false };
  }

  /**
   * Consumes Phase 14 POST_PASS_WORKFLOW_TRIGGERED and renders one cohesive message
   * containing BOTH reviewRequestUrl AND Phase 4 nextCoursePathways.
   */
  async handlePostPassEvent(input: {
    schoolId: string;
    branchId?: string | null;
    studentUserId: string;
    sourceRecordId: string;
    reviewRequestUrl: string | null;
    offerNextCourseOnPass: boolean;
    nextCourseNames: readonly string[];
    channels: readonly NotificationChannel[];
    contactAddresses?: Partial<Record<NotificationChannel, string>>;
  }): Promise<NotificationDto> {
    const parts: string[] = ['Congratulations on passing!'];
    if (input.reviewRequestUrl) {
      parts.push(`Please leave us a review: ${input.reviewRequestUrl}`);
    }
    if (input.offerNextCourseOnPass && input.nextCourseNames.length > 0) {
      parts.push(`Recommended next course(s): ${input.nextCourseNames.join(', ')}.`);
    }
    const res = await this.dispatchNotification({
      schoolId: input.schoolId,
      branchId: input.branchId ?? null,
      recipientUserId: input.studentUserId,
      recipientRole: 'STUDENT',
      eventKey: 'POST_PASS_WORKFLOW_TRIGGERED',
      category: NotificationCategory.POST_PASS,
      priority: NotificationPriority.NORMAL,
      title: 'Congratulations on Passing!',
      body: parts.join(' '),
      payloadJson: {
        reviewRequestUrl: input.reviewRequestUrl,
        offerNextCourseOnPass: input.offerNextCourseOnPass,
        nextCourseNames: input.nextCourseNames,
      },
      deepLinkUrl: '/progress',
      channels: input.channels,
      contactAddresses: input.contactAddresses,
      idempotencyKey: `post-pass-ntf-${input.studentUserId}-${input.sourceRecordId}`,
    });
    return res.notification;
  }

  /**
   * Scheduled/Cron 24h Day-Before Lesson Reminder Runner consuming Phase 3 lessonReminderLeadHours.
   */
  async runLessonReminderScheduler(
    schoolId: string,
    bookings: readonly BookingDto[],
    nowUtc: Date = new Date(),
  ): Promise<{ dispatchedCount: number; cancelledCount: number }> {
    let dispatchedCount = 0;
    let cancelledCount = 0;

    for (const bkg of bookings) {
      if (bkg.schoolId !== schoolId) continue;

      if (
        bkg.status === BookingStatus.CANCELLED ||
        bkg.status === BookingStatus.RESCHEDULED ||
        bkg.status === BookingStatus.DISRUPTED
      ) {
        for (const [k, job] of this.reminderJobs.entries()) {
          if (
            job.targetEntityId === bkg.id &&
            job.status === ScheduledReminderJobStatus.PENDING
          ) {
            this.reminderJobs.set(k, {
              ...job,
              status: ScheduledReminderJobStatus.CANCELLED,
            });
            cancelledCount += 1;
          }
        }
        continue;
      }

      if (bkg.status !== BookingStatus.CONFIRMED) continue;

      const leadResolved = await this.settingsService.resolveSetting(
        schoolId,
        'lessonReminderLeadHours',
        bkg.branchId,
      );
      const leadHoursList = Array.isArray(leadResolved.value)
        ? (leadResolved.value as number[])
        : [24];

      const startMs = new Date(bkg.startAtUtc).getTime();
      for (const leadHours of leadHoursList) {
        const fireAtMs = startMs - leadHours * 3_600_000;
        const fireAtIso = new Date(fireAtMs).toISOString();
        const jobKey = `${bkg.id}::LESSON_REMINDER::${leadHours}::${fireAtIso}`;
        const existingJob = this.reminderJobs.get(jobKey);
        if (existingJob?.status === ScheduledReminderJobStatus.DISPATCHED) {
          continue;
        }

        if (nowUtc.getTime() >= fireAtMs && nowUtc.getTime() < startMs) {
          await this.dispatchNotification({
            schoolId,
            branchId: bkg.branchId,
            recipientUserId: bkg.studentId,
            recipientRole: 'STUDENT',
            eventKey: 'LESSON_REMINDER',
            category: NotificationCategory.LESSONS,
            priority: NotificationPriority.NORMAL,
            title: `Lesson Reminder (${leadHours}h notice)`,
            body: `Your ${bkg.bookingType} starts at ${bkg.startAtUtc}.`,
            deepLinkUrl: `/bookings/${bkg.id}`,
            channels: [NotificationChannel.IN_APP],
            idempotencyKey: `rem-job-${jobKey}`,
          });
          this.reminderJobs.set(jobKey, {
            id: existingJob?.id ?? `srj_${crypto.randomUUID()}`,
            schoolId,
            reminderType: 'LESSON_REMINDER',
            targetEntityType: 'BOOKING',
            targetEntityId: bkg.id,
            leadHours,
            scheduledFireAtUtc: fireAtIso,
            status: ScheduledReminderJobStatus.DISPATCHED,
            dispatchedAtUtc: nowUtc.toISOString(),
          });
          dispatchedCount += 1;
        } else if (!existingJob) {
          this.reminderJobs.set(jobKey, {
            id: `srj_${crypto.randomUUID()}`,
            schoolId,
            reminderType: 'LESSON_REMINDER',
            targetEntityType: 'BOOKING',
            targetEntityId: bkg.id,
            leadHours,
            scheduledFireAtUtc: fireAtIso,
            status: ScheduledReminderJobStatus.PENDING,
            dispatchedAtUtc: null,
          });
        }
      }
    }

    return { dispatchedCount, cancelledCount };
  }

  async getInbox(
    ctx: SchoolOperationContext,
    filter?: { unreadOnly?: boolean; urgentOnly?: boolean },
  ): Promise<NotificationDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_NOTIFICATIONS');
    return [...this.notifications.values()]
      .filter(
        (n) =>
          n.schoolId === ctx.schoolId &&
          n.recipientUserId === ctx.actor.userId &&
          (!filter?.unreadOnly || n.readStatus === NotificationReadStatus.UNREAD) &&
          (!filter?.urgentOnly || n.priority === NotificationPriority.URGENT),
      )
      .sort((a, b) => b.createdAtUtc.localeCompare(a.createdAtUtc));
  }

  async getUnreadCount(ctx: SchoolOperationContext): Promise<number> {
    const inbox = await this.getInbox(ctx, { unreadOnly: true });
    return inbox.length;
  }

  async markAsRead(
    ctx: SchoolOperationContext,
    notificationId: string,
  ): Promise<NotificationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_NOTIFICATIONS');
    const n = this.notifications.get(notificationId);
    if (!n || n.schoolId !== ctx.schoolId || n.recipientUserId !== ctx.actor.userId) {
      throw new TenantAuthorizationError('Notification not found for user');
    }
    const updated: NotificationDto = {
      ...n,
      readStatus: NotificationReadStatus.READ,
      readAtUtc: new Date().toISOString(),
    };
    this.notifications.set(updated.id, updated);
    return updated;
  }

  async markAllAsRead(ctx: SchoolOperationContext): Promise<number> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_NOTIFICATIONS');
    const now = new Date().toISOString();
    let count = 0;
    for (const [id, n] of this.notifications.entries()) {
      if (
        n.schoolId === ctx.schoolId &&
        n.recipientUserId === ctx.actor.userId &&
        n.readStatus === NotificationReadStatus.UNREAD
      ) {
        this.notifications.set(id, {
          ...n,
          readStatus: NotificationReadStatus.READ,
          readAtUtc: now,
        });
        count += 1;
      }
    }
    return count;
  }

  async listDeliveryAttempts(
    ctx: SchoolOperationContext,
    notificationId?: string,
  ): Promise<NotificationDeliveryAttemptDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_DELIVERY_LOGS');
    return [...this.deliveryAttempts.values()].filter(
      (d) =>
        d.schoolId === ctx.schoolId &&
        (!notificationId || d.notificationId === notificationId),
    );
  }
}
