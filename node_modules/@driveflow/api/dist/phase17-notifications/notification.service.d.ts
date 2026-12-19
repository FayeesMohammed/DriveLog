import { BookingDto, IAuditLogService, IChannelProviderAdapter, IGuardianLinkLookupPort, IInvitationDeliveryPort, INotificationDeliveryPort, IOtpDeliveryPort, IOutboxService, NotificationCategory, NotificationChannel, NotificationDeliveryAttemptDto, NotificationDto, NotificationPreferenceDto, NotificationPriority, NotificationTemplateDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
export declare class NotificationError extends Error {
    constructor(message: string);
}
export declare class SandboxChannelAdapter implements IChannelProviderAdapter {
    readonly channel: NotificationChannel;
    readonly providerName: string;
    private readonly shouldFail;
    readonly sentMessages: Array<{
        schoolId: string;
        recipientAddress: string;
        subject: string;
        body: string;
        priority: NotificationPriority;
    }>;
    constructor(channel: NotificationChannel, providerName: string, shouldFail?: boolean);
    send(params: {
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
    }>;
}
export declare class Phase17NotificationService implements INotificationDeliveryPort, IOtpDeliveryPort, IInvitationDeliveryPort {
    private readonly authz;
    private readonly settingsService;
    private readonly guardianLinks;
    private readonly auditLog;
    private readonly outbox;
    private readonly templates;
    private readonly preferences;
    private readonly notifications;
    private readonly idempotencyKeys;
    private readonly deliveryAttempts;
    private readonly reminderJobs;
    private readonly adapters;
    constructor(authz: AuthorizationService, settingsService: SchoolSettingsService, guardianLinks: IGuardianLinkLookupPort, auditLog: IAuditLogService, outbox: IOutboxService, adapters?: readonly IChannelProviderAdapter[]);
    registerAdapter(adapter: IChannelProviderAdapter): void;
    private seedStarterTemplates;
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
    sendOtp(params: {
        schoolId: string;
        identifier: string;
        code: string;
        purpose: string;
        correlationId: string;
    }): Promise<{
        accepted: boolean;
    }>;
    sendInvitation(params: {
        schoolId: string;
        recipientIdentifier: string;
        invitationToken: string;
        roleSummary: string;
        correlationId: string;
    }): Promise<{
        accepted: boolean;
    }>;
    upsertTemplate(ctx: SchoolOperationContext, input: {
        eventKey: string;
        channel: NotificationChannel;
        locale?: string;
        priority: NotificationPriority;
        subjectTemplate: string;
        bodyTemplate: string;
        allowedVariables?: readonly string[];
        deepLinkPattern?: string | null;
    }): Promise<NotificationTemplateDto>;
    updatePreference(ctx: SchoolOperationContext, input: {
        eventCategory: NotificationCategory;
        inAppEnabled: boolean;
        emailEnabled: boolean;
        smsEnabled: boolean;
        whatsappEnabled: boolean;
        quietHoursStart?: string | null;
        quietHoursEnd?: string | null;
    }): Promise<NotificationPreferenceDto>;
    dispatchNotification(input: {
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
    }>;
    /**
     * Consumes Phase 14 POST_PASS_WORKFLOW_TRIGGERED and renders one cohesive message
     * containing BOTH reviewRequestUrl AND Phase 4 nextCoursePathways.
     */
    handlePostPassEvent(input: {
        schoolId: string;
        branchId?: string | null;
        studentUserId: string;
        sourceRecordId: string;
        reviewRequestUrl: string | null;
        offerNextCourseOnPass: boolean;
        nextCourseNames: readonly string[];
        channels: readonly NotificationChannel[];
        contactAddresses?: Partial<Record<NotificationChannel, string>>;
    }): Promise<NotificationDto>;
    /**
     * Scheduled/Cron 24h Day-Before Lesson Reminder Runner consuming Phase 3 lessonReminderLeadHours.
     */
    runLessonReminderScheduler(schoolId: string, bookings: readonly BookingDto[], nowUtc?: Date): Promise<{
        dispatchedCount: number;
        cancelledCount: number;
    }>;
    getInbox(ctx: SchoolOperationContext, filter?: {
        unreadOnly?: boolean;
        urgentOnly?: boolean;
    }): Promise<NotificationDto[]>;
    getUnreadCount(ctx: SchoolOperationContext): Promise<number>;
    markAsRead(ctx: SchoolOperationContext, notificationId: string): Promise<NotificationDto>;
    markAllAsRead(ctx: SchoolOperationContext): Promise<number>;
    listDeliveryAttempts(ctx: SchoolOperationContext, notificationId?: string): Promise<NotificationDeliveryAttemptDto[]>;
}
//# sourceMappingURL=notification.service.d.ts.map