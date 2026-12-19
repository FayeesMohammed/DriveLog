import { SchoolRole } from './enums.js';
/**
 * Fake adapter for Phase 2 permission resolution (PENDING_INTEGRATION).
 */
export class FakePermissionResolverAdapter {
    async resolveEffectivePermissions(params) {
        if (!params.membership || !params.membership.isActive) {
            return [];
        }
        switch (params.membership.role) {
            case SchoolRole.SCHOOL_ADMIN:
                return ['school:*', 'branch:*', 'file:*'];
            case SchoolRole.BRANCH_MANAGER:
                return ['branch:read', 'branch:manage', 'file:read', 'file:write'];
            case SchoolRole.INSTRUCTOR:
                return ['lesson:read', 'session:note', 'sos:trigger', 'file:read'];
            case SchoolRole.STAFF:
                return ['booking:read', 'file:read'];
            case SchoolRole.STUDENT:
            case SchoolRole.GUARDIAN:
                return ['self:read', 'sos:trigger'];
            default:
                return [];
        }
    }
}
/**
 * Fake adapter for Phase 17 notification delivery (PENDING_INTEGRATION).
 */
export class FakeNotificationDeliveryAdapter {
    deliveredReminders = [];
    async deliverReminder(params) {
        this.deliveredReminders.push(params);
        return {
            accepted: true,
            deliveryTrackingId: `fake-delivery-${params.reminderKey}`,
        };
    }
}
//# sourceMappingURL=fakes.js.map