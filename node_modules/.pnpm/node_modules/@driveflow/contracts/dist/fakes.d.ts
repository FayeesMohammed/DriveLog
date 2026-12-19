import { GuardianLinkFlag } from './enums.js';
import { SchoolMembershipDto } from './dtos.js';
import { INotificationDeliveryPort, IPermissionResolverPort } from './ports.js';
import { IAssignmentLookupPort, IGuardianLinkLookupPort, IInvitationDeliveryPort, IOtpDeliveryPort } from './phase2-ports.js';
import { IInvoiceRequestPort, IStudentProfilePort, ITrialBookingPort } from './phase5-enquiries.js';
import { ISessionExecutionLookupPort } from './phase8-fleet.js';
import { IPractisedVehicleHistoryPort } from './phase9-scheduling.js';
import { IInternalAssessmentLookupPort, Phase14InternalAssessmentSummaryDto } from './phase11-progress.js';
import { DueBeforeTestEligibilityResult, IPaymentGateEligibilityPort } from './phase14-tests.js';
/**
 * Fake adapter for Phase 2 permission resolution (uses canonical Phase 2 keys).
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
/**
 * Fake adapter for Phase 7 instructor assignment lookup (PENDING_INTEGRATION).
 */
export declare class FakeAssignmentLookupAdapter implements IAssignmentLookupPort {
    private readonly assignments;
    setAssignments(schoolId: string, instructorUserId: string, studentIds: string[]): void;
    getAssignedStudentIds(params: {
        schoolId: string;
        instructorUserId: string;
    }): Promise<readonly string[]>;
}
/**
 * Fake adapter for Phase 6 guardian link lookup (PENDING_INTEGRATION).
 */
export declare class FakeGuardianLinkLookupAdapter implements IGuardianLinkLookupPort {
    private readonly links;
    setLinks(schoolId: string, guardianUserId: string, entries: Array<{
        studentId: string;
        enabled: boolean;
        flags: readonly GuardianLinkFlag[];
    }>): void;
    getLinkedStudents(params: {
        schoolId: string;
        guardianUserId: string;
        requiredFlag?: GuardianLinkFlag;
    }): Promise<readonly {
        studentId: string;
        enabled: boolean;
        flags: readonly GuardianLinkFlag[];
    }[]>;
}
/**
 * Fake adapter for Phase 17 OTP delivery (PENDING_INTEGRATION).
 * Never used in production; Phase 2 startup fails if test OTP mode is enabled in production.
 */
export declare class FakeOtpDeliveryAdapter implements IOtpDeliveryPort {
    readonly sentOtps: Array<{
        schoolId: string;
        identifier: string;
        code: string;
        purpose: string;
        correlationId: string;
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
}
/**
 * Fake adapter for Phase 17 invitation delivery (PENDING_INTEGRATION).
 */
export declare class FakeInvitationDeliveryAdapter implements IInvitationDeliveryPort {
    readonly sentInvitations: Array<{
        schoolId: string;
        recipientIdentifier: string;
        invitationToken: string;
        roleSummary: string;
        correlationId: string;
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
}
/**
 * Fake adapter for Phase 6 student profile creation/lookup (PENDING_INTEGRATION).
 */
export declare class FakeStudentProfileAdapter implements IStudentProfilePort {
    readonly createdStudents: Array<{
        studentId: string;
        schoolId: string;
        phoneE164: string;
        existingLicenceStatus: string;
        preferredPickupLocation: string | null;
        preferredInstructorGender: string;
    }>;
    findOrCreateStudentFromAdmission(_ctx: unknown, input: {
        schoolId: string;
        phoneE164: string;
        existingLicenceStatus: string;
        preferredPickupLocation: string | null;
        preferredInstructorGender: string;
    }): Promise<{
        studentId: string;
    }>;
}
/**
 * Fake adapter for Phase 9 trial booking request (PENDING_INTEGRATION).
 */
export declare class FakeTrialBookingAdapter implements ITrialBookingPort {
    readonly requestedTrials: Array<{
        bookingId: string;
        enquiryId: string;
    }>;
    requestTrialBooking(_ctx: unknown, input: {
        enquiryId: string;
    }): Promise<{
        bookingId: string;
    }>;
}
/**
 * Fake adapter for Phase 15 invoice request (PENDING_INTEGRATION).
 */
export declare class FakeInvoiceRequestAdapter implements IInvoiceRequestPort {
    readonly requestedInvoices: Array<{
        invoiceId: string;
        referenceId: string;
        totalAmount: string;
    }>;
    requestInvoiceForSnapshot(_ctx: unknown, input: {
        referenceId: string;
        snapshot: {
            totalAmount: string;
        };
    }): Promise<{
        invoiceId: string;
    }>;
}
/**
 * Fake adapter for Phase 10 session execution lookup (PENDING_INTEGRATION).
 */
export declare class FakeSessionExecutionLookupAdapter implements ISessionExecutionLookupPort {
    private readonly windows;
    addExecutionWindow(w: {
        schoolId: string;
        vehicleId: string;
        startIso: string;
        endIso: string;
        executionId: string;
        instructorId: string;
        studentId: string;
    }): void;
    findExecutionByVehicleAndTime(params: {
        schoolId: string;
        vehicleId: string;
        timestampIso: string;
    }): Promise<{
        executionId: string;
        instructorId: string;
        studentId: string;
    } | null>;
}
/**
 * Fake adapter for Phase 10 practised-vehicle history lookup (PENDING_INTEGRATION).
 */
export declare class FakePractisedVehicleHistoryAdapter implements IPractisedVehicleHistoryPort {
    private readonly history;
    setHistory(schoolId: string, studentId: string, entries: Array<{
        vehicleId: string;
        completedLessonCount: number;
    }>): void;
    getMostPractisedVehiclesForStudent(params: {
        schoolId: string;
        studentId: string;
    }): Promise<readonly {
        vehicleId: string;
        completedLessonCount: number;
    }[]>;
}
/**
 * Fake adapter for Phase 14 internal assessment lookup (PENDING_INTEGRATION).
 */
export declare class FakeInternalAssessmentLookupAdapter implements IInternalAssessmentLookupPort {
    private readonly results;
    setLatestAssessment(schoolId: string, studentId: string, enrollmentId: string, summary: Phase14InternalAssessmentSummaryDto): void;
    getLatestInternalAssessment(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string;
    }): Promise<Phase14InternalAssessmentSummaryDto | null>;
}
/**
 * Fake adapter for Phase 15 dueBeforeTest payment gate eligibility (PENDING_INTEGRATION).
 */
export declare class FakePaymentGateEligibilityAdapter implements IPaymentGateEligibilityPort {
    private readonly statuses;
    setEligibility(schoolId: string, studentId: string, result: DueBeforeTestEligibilityResult): void;
    checkDueBeforeTestEligibility(params: {
        schoolId: string;
        studentId: string;
        enrollmentId: string | null;
    }): Promise<DueBeforeTestEligibilityResult>;
}
//# sourceMappingURL=fakes.d.ts.map