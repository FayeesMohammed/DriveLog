import { BookingDisruptionDto, BookingDto, BookingType, BookingWaitlistEntryDto, IAuditLogService, IIdempotencyService, IOutboxService, IPractisedVehicleHistoryPort, ISchedulerService, InstructorGenderPreference, SchoolOperationContext, TransmissionType } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { InstructorService } from '../phase7-instructors/instructor.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import { EntitlementLedgerService } from './entitlement-ledger.service.js';
export declare class SchedulingError extends Error {
    constructor(message: string);
}
export declare class SchedulingService {
    private readonly platformStore;
    private readonly authz;
    private readonly settings;
    private readonly instructorService;
    private readonly fleetService;
    private readonly ledger;
    private readonly practisedVehiclePort;
    private readonly scheduler;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly bookings;
    private readonly waitlist;
    private readonly disruptions;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, settings: SchoolSettingsService, instructorService: InstructorService, fleetService: FleetService, ledger: EntitlementLedgerService, practisedVehiclePort: IPractisedVehicleHistoryPort, scheduler: ISchedulerService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateBranch;
    private assertNoOverlap;
    createBooking(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        isSelfBooking?: boolean;
        branchId: string;
        bookingType: BookingType;
        studentId: string;
        grantId?: string | null;
        enrollmentId?: string | null;
        purchaseId?: string | null;
        trialRequestId?: string | null;
        officialTestId?: string | null;
        officialTestKind?: 'LL_THEORY' | 'DL_PRACTICAL';
        instructorId?: string | null;
        vehicleId?: string | null;
        simulatorId?: string | null;
        theoryTopicRef?: string | null;
        startAtUtc: string;
        endAtUtc: string;
        pickupLocation?: {
            label: string;
            address: string;
        } | null;
        preferredInstructorGender?: InstructorGenderPreference;
        preferredTransmission?: TransmissionType;
    }): Promise<BookingDto>;
    /**
     * Cancels a booking, enforcing Phase 3 cancellationCutoffMinutes ->
     * CANCELLED_ON_TIME (release credit) vs CANCELLED_LATE (consume via outcome matrix),
     * and triggers waitlist offer using Phase 3 waitlistOfferWindowMinutes.
     */
    cancelBooking(ctx: SchoolOperationContext, params: {
        bookingId: string;
        isSelfCancel?: boolean;
        nowUtc?: Date;
    }): Promise<{
        booking: BookingDto;
        offeredWaitlistEntry: BookingWaitlistEntryDto | null;
    }>;
    joinWaitlist(ctx: SchoolOperationContext, params: {
        branchId: string;
        bookingType: BookingType;
        studentId: string;
        slotStartAtUtc: string;
        slotEndAtUtc: string;
    }): Promise<BookingWaitlistEntryDto>;
    /**
     * Reacts to Phase 7 INSTRUCTOR_UNAVAILABLE_URGENT or Phase 8 VEHICLE_BREAKDOWN
     * by flagging every affected confirmed booking as DISRUPTED.
     */
    flagDisruptedBookings(ctx: SchoolOperationContext, params: {
        triggerType: 'INSTRUCTOR_UNAVAILABLE' | 'VEHICLE_BREAKDOWN';
        resourceId: string;
        sourceEventId: string;
    }): Promise<BookingDisruptionDto[]>;
    getBooking(schoolId: string, bookingId: string): BookingDto | null;
}
//# sourceMappingURL=scheduling.service.d.ts.map