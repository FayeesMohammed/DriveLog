import { SchoolMembershipDto } from './dtos.js';
import { INotificationDeliveryPort, IPermissionResolverPort } from './ports.js';
/**
 * Fake adapter for Phase 2 permission resolution (PENDING_INTEGRATION).
 */
export declare class FakePermissionResolverAdapter implements IPermissionResolverPort {
    resolveEffectivePermissions(params: {
        userId: string;
        membership: SchoolMembershipDto | null;
    }): Promise<readonly string[]>;
}
/**
 * Fake adapter for Phase 17 notification delivery (PENDING_INTEGRATION).
 */
export declare class FakeNotificationDeliveryAdapter implements INotificationDeliveryPort {
    readonly deliveredReminders: Array<{
        schoolId: string;
        branchId: string | null;
        reminderKey: string;
        recipientRef: string;
        notificationType: string;
        payloadRef: string;
        correlationId: string;
    }>;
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
//# sourceMappingURL=fakes.d.ts.map