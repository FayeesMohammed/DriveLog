export var NotificationChannel;
(function (NotificationChannel) {
    NotificationChannel["IN_APP"] = "IN_APP";
    NotificationChannel["EMAIL"] = "EMAIL";
    NotificationChannel["SMS"] = "SMS";
    NotificationChannel["WHATSAPP"] = "WHATSAPP";
})(NotificationChannel || (NotificationChannel = {}));
export var NotificationPriority;
(function (NotificationPriority) {
    NotificationPriority["URGENT"] = "URGENT";
    NotificationPriority["HIGH"] = "HIGH";
    NotificationPriority["NORMAL"] = "NORMAL";
    NotificationPriority["LOW"] = "LOW";
})(NotificationPriority || (NotificationPriority = {}));
export var NotificationCategory;
(function (NotificationCategory) {
    NotificationCategory["LESSONS"] = "LESSONS";
    NotificationCategory["LICENCE_AND_TESTS"] = "LICENCE_AND_TESTS";
    NotificationCategory["PAYMENTS"] = "PAYMENTS";
    NotificationCategory["PAYROLL"] = "PAYROLL";
    NotificationCategory["POST_PASS"] = "POST_PASS";
    NotificationCategory["URGENT_SAFETY"] = "URGENT_SAFETY";
    NotificationCategory["DISRUPTIONS"] = "DISRUPTIONS";
})(NotificationCategory || (NotificationCategory = {}));
export var NotificationReadStatus;
(function (NotificationReadStatus) {
    NotificationReadStatus["UNREAD"] = "UNREAD";
    NotificationReadStatus["READ"] = "READ";
})(NotificationReadStatus || (NotificationReadStatus = {}));
export var NotificationDeliveryStatus;
(function (NotificationDeliveryStatus) {
    NotificationDeliveryStatus["QUEUED"] = "QUEUED";
    NotificationDeliveryStatus["SENDING"] = "SENDING";
    NotificationDeliveryStatus["SENT"] = "SENT";
    NotificationDeliveryStatus["DELIVERED"] = "DELIVERED";
    NotificationDeliveryStatus["FAILED"] = "FAILED";
    NotificationDeliveryStatus["SKIPPED_OPT_OUT"] = "SKIPPED_OPT_OUT";
    NotificationDeliveryStatus["SKIPPED_NO_CONTACT"] = "SKIPPED_NO_CONTACT";
    NotificationDeliveryStatus["BOUNCED"] = "BOUNCED";
})(NotificationDeliveryStatus || (NotificationDeliveryStatus = {}));
export var ScheduledReminderJobStatus;
(function (ScheduledReminderJobStatus) {
    ScheduledReminderJobStatus["PENDING"] = "PENDING";
    ScheduledReminderJobStatus["DISPATCHED"] = "DISPATCHED";
    ScheduledReminderJobStatus["CANCELLED"] = "CANCELLED";
    ScheduledReminderJobStatus["SKIPPED"] = "SKIPPED";
})(ScheduledReminderJobStatus || (ScheduledReminderJobStatus = {}));
//# sourceMappingURL=phase17-notifications.js.map