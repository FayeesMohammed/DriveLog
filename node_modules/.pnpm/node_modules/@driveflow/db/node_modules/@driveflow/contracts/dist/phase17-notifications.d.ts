export declare enum NotificationChannel {
    IN_APP = "IN_APP",
    EMAIL = "EMAIL",
    SMS = "SMS",
    WHATSAPP = "WHATSAPP"
}
export declare enum NotificationPriority {
    URGENT = "URGENT",
    HIGH = "HIGH",
    NORMAL = "NORMAL",
    LOW = "LOW"
}
export declare enum NotificationCategory {
    LESSONS = "LESSONS",
    LICENCE_AND_TESTS = "LICENCE_AND_TESTS",
    PAYMENTS = "PAYMENTS",
    PAYROLL = "PAYROLL",
    POST_PASS = "POST_PASS",
    URGENT_SAFETY = "URGENT_SAFETY",
    DISRUPTIONS = "DISRUPTIONS"
}
export declare enum NotificationReadStatus {
    UNREAD = "UNREAD",
    READ = "READ"
}
export declare enum NotificationDeliveryStatus {
    QUEUED = "QUEUED",
    SENDING = "SENDING",
    SENT = "SENT",
    DELIVERED = "DELIVERED",
    FAILED = "FAILED",
    SKIPPED_OPT_OUT = "SKIPPED_OPT_OUT",
    SKIPPED_NO_CONTACT = "SKIPPED_NO_CONTACT",
    BOUNCED = "BOUNCED"
}
export declare enum ScheduledReminderJobStatus {
    PENDING = "PENDING",
    DISPATCHED = "DISPATCHED",
    CANCELLED = "CANCELLED",
    SKIPPED = "SKIPPED"
}
export interface NotificationTemplateDto {
    readonly id: string;
    readonly schoolId: string | null;
    readonly eventKey: string;
    readonly channel: NotificationChannel;
    readonly locale: string;
    readonly priority: NotificationPriority;
    readonly subjectTemplate: string;
    readonly bodyTemplate: string;
    readonly allowedVariables: readonly string[];
    readonly actionLabel: string | null;
    readonly deepLinkPattern: string | null;
    readonly isActive: boolean;
    readonly version: number;
    readonly updatedById: string;
    readonly updatedAtUtc: string;
}
export interface NotificationPreferenceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly userId: string;
    readonly eventCategory: NotificationCategory;
    readonly inAppEnabled: boolean;
    readonly emailEnabled: boolean;
    readonly smsEnabled: boolean;
    readonly whatsappEnabled: boolean;
    readonly quietHoursStart: string | null;
    readonly quietHoursEnd: string | null;
}
export interface NotificationDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string | null;
    readonly recipientUserId: string;
    readonly recipientRole: string;
    readonly eventKey: string;
    readonly category: NotificationCategory;
    readonly priority: NotificationPriority;
    readonly title: string;
    readonly body: string;
    readonly payloadJson: Record<string, unknown>;
    readonly deepLinkUrl: string | null;
    readonly readStatus: NotificationReadStatus;
    readonly readAtUtc: string | null;
    readonly dismissedAtUtc: string | null;
    readonly idempotencyKey: string;
    readonly createdAtUtc: string;
}
export interface NotificationDeliveryAttemptDto {
    readonly id: string;
    readonly schoolId: string;
    readonly notificationId: string;
    readonly channel: NotificationChannel;
    readonly providerName: string;
    readonly providerMessageId: string | null;
    readonly recipientAddressMasked: string | null;
    readonly deliveryStatus: NotificationDeliveryStatus;
    readonly attemptCount: number;
    readonly lastErrorCode: string | null;
    readonly lastErrorMessage: string | null;
    readonly sentAtUtc: string | null;
    readonly deliveredAtUtc: string | null;
    readonly failedAtUtc: string | null;
}
export interface ScheduledReminderJobDto {
    readonly id: string;
    readonly schoolId: string;
    readonly reminderType: 'LESSON_REMINDER';
    readonly targetEntityType: 'BOOKING';
    readonly targetEntityId: string;
    readonly leadHours: number;
    readonly scheduledFireAtUtc: string;
    readonly status: ScheduledReminderJobStatus;
    readonly dispatchedAtUtc: string | null;
}
export interface IChannelProviderAdapter {
    readonly channel: NotificationChannel;
    readonly providerName: string;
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
//# sourceMappingURL=phase17-notifications.d.ts.map