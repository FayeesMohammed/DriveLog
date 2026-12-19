import { SchoolRole } from './enums.js';
import { SchoolMembershipDto } from './dtos.js';
import { INotificationDeliveryPort, IPermissionResolverPort } from './ports.js';

/**
 * Fake adapter for Phase 2 permission resolution (PENDING_INTEGRATION).
 */
export class FakePermissionResolverAdapter implements IPermissionResolverPort {
  async resolveEffectivePermissions(params: {
    userId: string;
    membership: SchoolMembershipDto | null;
  }): Promise<readonly string[]> {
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
export class FakeNotificationDeliveryAdapter implements INotificationDeliveryPort {
  public readonly deliveredReminders: Array<{
    schoolId: string;
    branchId: string | null;
    reminderKey: string;
    recipientRef: string;
    notificationType: string;
    payloadRef: string;
    correlationId: string;
  }> = [];

  async deliverReminder(params: {
    schoolId: string;
    branchId: string | null;
    reminderKey: string;
    recipientRef: string;
    notificationType: string;
    payloadRef: string;
    correlationId: string;
  }): Promise<{ accepted: boolean; deliveryTrackingId: string }> {
    this.deliveredReminders.push(params);
    return {
      accepted: true,
      deliveryTrackingId: `fake-delivery-${params.reminderKey}`,
    };
  }
}
