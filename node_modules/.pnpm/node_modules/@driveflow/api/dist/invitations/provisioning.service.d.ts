import { IAuditLogService, IIdempotencyService, IInvitationDeliveryPort, OperationContext, SchoolOperationContext } from '@driveflow/contracts';
import { PasswordService } from '../authentication/password.service.js';
import { Phase2Store } from '../users/identity-store.js';
export declare class ProvisioningService {
    private readonly store;
    private readonly passwordService;
    private readonly idempotency;
    private readonly invitationDelivery;
    private readonly auditLog;
    constructor(store: Phase2Store, passwordService: PasswordService, idempotency: IIdempotencyService, invitationDelivery: IInvitationDeliveryPort | null, auditLog: IAuditLogService);
    inviteStaff(ctx: SchoolOperationContext, params: {
        identifier: string;
        roleIds: string[];
        allBranches: boolean;
        branchIds: string[];
        expiryDays?: number;
        nowMs?: number;
    }): Promise<{
        invitationId: string;
        rawToken: string;
    }>;
    acceptStaffInvitation(ctx: OperationContext, params: {
        rawToken: string;
        fullName: string;
        password: string;
        nowMs?: number;
    }): Promise<{
        userId: string;
        membershipId: string;
    }>;
    /**
     * Handles Phase 6 `student.created` event idempotently.
     * Shared phone numbers never create a second login.
     */
    handleStudentCreatedEvent(params: {
        ctx: SchoolOperationContext;
        idempotencyKey: string;
        studentId: string;
        fullName: string;
        phone?: string | null;
        email?: string | null;
    }): Promise<{
        provisioned: boolean;
        userId: string | null;
    }>;
    /**
     * Handles Phase 6 `enrollment.created` event idempotently.
     * Under ON_ENROLLMENT policy, sends exactly one invitation.
     */
    handleEnrollmentCreatedEvent(params: {
        ctx: SchoolOperationContext;
        idempotencyKey: string;
        studentId: string;
    }): Promise<{
        invited: boolean;
    }>;
}
//# sourceMappingURL=provisioning.service.d.ts.map