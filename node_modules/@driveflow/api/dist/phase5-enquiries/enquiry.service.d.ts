import { CommunicationChannel, EnquiryDto, EnquiryStatus, ExistingLicenceStatus, FollowUpChannel, FollowUpDto, IAuditLogService, IOutboxService, ISchedulerService, ITrialBookingPort, InstructorGenderPreference, SchoolOperationContext, TransmissionType, TrialOutcome, TrialRequestDto } from '@driveflow/contracts';
import { ExponentialRateLimiter } from '../authentication/rate-limiter.service.js';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class EnquiryError extends Error {
    constructor(message: string);
}
export interface CreateEnquiryInput {
    readonly preferredBranchId: string;
    readonly source: string;
    readonly fullName: string;
    readonly phone: string;
    readonly email?: string | null;
    readonly dateOfBirth?: string | null;
    readonly interestedProductId?: string | null;
    readonly licenceCategoryCode?: string | null;
    readonly preferredTransmission?: TransmissionType;
    readonly existingLicenceStatus?: ExistingLicenceStatus;
    readonly existingLicenceNumber?: string | null;
    readonly existingLicenceExpiryDate?: string | null;
    readonly preferredPickupLocation?: string | null;
    readonly homeAddress?: string | null;
    readonly preferredInstructorGender?: InstructorGenderPreference;
    readonly preferredTimeWindow?: string | null;
    readonly preferredCommunicationChannel?: CommunicationChannel;
    readonly assignedStaffId?: string | null;
    readonly notes?: string | null;
}
export declare class EnquiryService {
    private readonly platformStore;
    private readonly authz;
    private readonly settings;
    private readonly trialBookingPort;
    private readonly scheduler;
    private readonly rateLimiter;
    private readonly auditLog;
    private readonly outbox;
    private readonly enquiries;
    private readonly followUps;
    private readonly trialRequests;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, settings: SchoolSettingsService, trialBookingPort: ITrialBookingPort, scheduler: ISchedulerService, rateLimiter: ExponentialRateLimiter, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateBranch;
    private findDuplicateMatches;
    /**
     * Unauthenticated public intake endpoint scoped by school code & branch ID.
     * Enforces honeypot spam check and IP rate limiting.
     */
    submitPublicIntake(params: {
        schoolCode: string;
        branchId: string;
        clientIp: string;
        honeypot?: string | null;
        correlationId: string;
        input: Omit<CreateEnquiryInput, 'preferredBranchId' | 'source' | 'assignedStaffId'>;
    }): Promise<{
        enquiryId: string;
        status: EnquiryStatus;
    }>;
    createEnquiry(ctx: SchoolOperationContext, input: CreateEnquiryInput): Promise<EnquiryDto>;
    private createEnquiryInternal;
    assignEnquiry(ctx: SchoolOperationContext, enquiryId: string, assignedStaffId: string): Promise<EnquiryDto>;
    transitionStatus(ctx: SchoolOperationContext, enquiryId: string, toStatus: EnquiryStatus, note?: string | null): Promise<EnquiryDto>;
    scheduleFollowUp(ctx: SchoolOperationContext, params: {
        enquiryId: string;
        scheduledAtUtc: string;
        channel: FollowUpChannel;
        assignedStaffId: string;
        notes?: string | null;
    }): Promise<FollowUpDto>;
    requestTrialLesson(ctx: SchoolOperationContext, params: {
        enquiryId: string;
        isFreeTrialOverride?: boolean;
        overrideReason?: string | null;
    }): Promise<TrialRequestDto>;
    recordTrialOutcome(ctx: SchoolOperationContext, params: {
        trialRequestId: string;
        outcome: TrialOutcome;
        phase10ExecutionConfirmed: boolean;
    }): Promise<TrialRequestDto>;
    getEnquiry(schoolId: string, enquiryId: string): EnquiryDto | null;
}
//# sourceMappingURL=enquiry.service.d.ts.map