import { GuardianLinkFlag, SchoolRole } from './enums.js';
import { SchoolMembershipDto } from './dtos.js';
import { INotificationDeliveryPort, IPermissionResolverPort } from './ports.js';
import {
  IAssignmentLookupPort,
  IGuardianLinkLookupPort,
  IInvitationDeliveryPort,
  IOtpDeliveryPort,
} from './phase2-ports.js';
import {
  IInvoiceRequestPort,
  IStudentProfilePort,
  ITrialBookingPort,
} from './phase5-enquiries.js';
import { ISessionExecutionLookupPort } from './phase8-fleet.js';
import { IPractisedVehicleHistoryPort } from './phase9-scheduling.js';
import {
  IInternalAssessmentLookupPort,
  Phase14InternalAssessmentSummaryDto,
} from './phase11-progress.js';
import {
  DueBeforeTestEligibilityResult,
  IPaymentGateEligibilityPort,
} from './phase14-tests.js';
import { BASELINE_SELF_SERVICE_PERMISSIONS } from './permission-registry.js';

/**
 * Fake adapter for Phase 2 permission resolution (uses canonical Phase 2 keys).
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
        return [
          'CAN_VIEW_USERS',
          'CAN_MANAGE_ROLES',
          'CAN_ASSIGN_PERMISSIONS',
          'CAN_VIEW_BRANCHES',
          'CAN_MANAGE_BRANCHES',
          'CAN_VIEW_STUDENT_DOCUMENTS',
          'CAN_UPLOAD_STUDENT_DOCUMENTS',
          ...BASELINE_SELF_SERVICE_PERMISSIONS,
        ];
      case SchoolRole.BRANCH_MANAGER:
        return [
          'CAN_VIEW_BRANCHES',
          'CAN_MANAGE_BRANCHES',
          'CAN_VIEW_STUDENT_DOCUMENTS',
          'CAN_UPLOAD_STUDENT_DOCUMENTS',
          ...BASELINE_SELF_SERVICE_PERMISSIONS,
        ];
      case SchoolRole.INSTRUCTOR:
        return [
          'CAN_VIEW_LESSON_OPERATIONS',
          'CAN_START_LESSONS',
          'CAN_TRIGGER_SOS',
          ...BASELINE_SELF_SERVICE_PERMISSIONS,
        ];
      case SchoolRole.STAFF:
        return ['CAN_VIEW_BOOKINGS', ...BASELINE_SELF_SERVICE_PERMISSIONS];
      case SchoolRole.STUDENT:
      case SchoolRole.GUARDIAN:
        return [...BASELINE_SELF_SERVICE_PERMISSIONS];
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

/**
 * Fake adapter for Phase 7 instructor assignment lookup (PENDING_INTEGRATION).
 */
export class FakeAssignmentLookupAdapter implements IAssignmentLookupPort {
  private readonly assignments = new Map<string, string[]>();

  setAssignments(schoolId: string, instructorUserId: string, studentIds: string[]): void {
    this.assignments.set(`${schoolId}::${instructorUserId}`, [...studentIds]);
  }

  async getAssignedStudentIds(params: {
    schoolId: string;
    instructorUserId: string;
  }): Promise<readonly string[]> {
    return this.assignments.get(`${params.schoolId}::${params.instructorUserId}`) ?? [];
  }
}

/**
 * Fake adapter for Phase 6 guardian link lookup (PENDING_INTEGRATION).
 */
export class FakeGuardianLinkLookupAdapter implements IGuardianLinkLookupPort {
  private readonly links = new Map<
    string,
    Array<{ studentId: string; enabled: boolean; flags: readonly GuardianLinkFlag[] }>
  >();

  setLinks(
    schoolId: string,
    guardianUserId: string,
    entries: Array<{ studentId: string; enabled: boolean; flags: readonly GuardianLinkFlag[] }>,
  ): void {
    this.links.set(`${schoolId}::${guardianUserId}`, [...entries]);
  }

  async getLinkedStudents(params: {
    schoolId: string;
    guardianUserId: string;
    requiredFlag?: GuardianLinkFlag;
  }): Promise<readonly { studentId: string; enabled: boolean; flags: readonly GuardianLinkFlag[] }[]> {
    const all = this.links.get(`${params.schoolId}::${params.guardianUserId}`) ?? [];
    return all.filter(
      (l) =>
        l.enabled &&
        (!params.requiredFlag || l.flags.includes(params.requiredFlag)),
    );
  }
}

/**
 * Fake adapter for Phase 17 OTP delivery (PENDING_INTEGRATION).
 * Never used in production; Phase 2 startup fails if test OTP mode is enabled in production.
 */
export class FakeOtpDeliveryAdapter implements IOtpDeliveryPort {
  public readonly sentOtps: Array<{
    schoolId: string;
    identifier: string;
    code: string;
    purpose: string;
    correlationId: string;
  }> = [];

  async sendOtp(params: {
    schoolId: string;
    identifier: string;
    code: string;
    purpose: string;
    correlationId: string;
  }): Promise<{ accepted: boolean }> {
    this.sentOtps.push(params);
    return { accepted: true };
  }
}

/**
 * Fake adapter for Phase 17 invitation delivery (PENDING_INTEGRATION).
 */
export class FakeInvitationDeliveryAdapter implements IInvitationDeliveryPort {
  public readonly sentInvitations: Array<{
    schoolId: string;
    recipientIdentifier: string;
    invitationToken: string;
    roleSummary: string;
    correlationId: string;
  }> = [];

  async sendInvitation(params: {
    schoolId: string;
    recipientIdentifier: string;
    invitationToken: string;
    roleSummary: string;
    correlationId: string;
  }): Promise<{ accepted: boolean }> {
    this.sentInvitations.push(params);
    return { accepted: true };
  }
}

/**
 * Fake adapter for Phase 6 student profile creation/lookup (PENDING_INTEGRATION).
 */
export class FakeStudentProfileAdapter implements IStudentProfilePort {
  public readonly createdStudents: Array<{ studentId: string; schoolId: string; phoneE164: string; existingLicenceStatus: string; preferredPickupLocation: string | null; preferredInstructorGender: string }> = [];

  async findOrCreateStudentFromAdmission(
    _ctx: unknown,
    input: {
      schoolId: string;
      phoneE164: string;
      existingLicenceStatus: string;
      preferredPickupLocation: string | null;
      preferredInstructorGender: string;
    },
  ): Promise<{ studentId: string }> {
    const existing = this.createdStudents.find(
      (s) => s.schoolId === input.schoolId && s.phoneE164 === input.phoneE164,
    );
    if (existing) return { studentId: existing.studentId };
    const studentId = `stu_${this.createdStudents.length + 1}`;
    this.createdStudents.push({
      studentId,
      schoolId: input.schoolId,
      phoneE164: input.phoneE164,
      existingLicenceStatus: input.existingLicenceStatus,
      preferredPickupLocation: input.preferredPickupLocation,
      preferredInstructorGender: input.preferredInstructorGender,
    });
    return { studentId };
  }
}

/**
 * Fake adapter for Phase 9 trial booking request (PENDING_INTEGRATION).
 */
export class FakeTrialBookingAdapter implements ITrialBookingPort {
  public readonly requestedTrials: Array<{ bookingId: string; enquiryId: string }> = [];

  async requestTrialBooking(
    _ctx: unknown,
    input: { enquiryId: string },
  ): Promise<{ bookingId: string }> {
    const bookingId = `trk_${this.requestedTrials.length + 1}`;
    this.requestedTrials.push({ bookingId, enquiryId: input.enquiryId });
    return { bookingId };
  }
}

/**
 * Fake adapter for Phase 15 invoice request (PENDING_INTEGRATION).
 */
export class FakeInvoiceRequestAdapter implements IInvoiceRequestPort {
  public readonly requestedInvoices: Array<{ invoiceId: string; referenceId: string; totalAmount: string }> = [];

  async requestInvoiceForSnapshot(
    _ctx: unknown,
    input: { referenceId: string; snapshot: { totalAmount: string } },
  ): Promise<{ invoiceId: string }> {
    const invoiceId = `inv15_${this.requestedInvoices.length + 1}`;
    this.requestedInvoices.push({
      invoiceId,
      referenceId: input.referenceId,
      totalAmount: input.snapshot.totalAmount,
    });
    return { invoiceId };
  }
}

/**
 * Fake adapter for Phase 10 session execution lookup (PENDING_INTEGRATION).
 */
export class FakeSessionExecutionLookupAdapter implements ISessionExecutionLookupPort {
  private readonly windows: Array<{
    schoolId: string;
    vehicleId: string;
    startIso: string;
    endIso: string;
    executionId: string;
    instructorId: string;
    studentId: string;
  }> = [];

  addExecutionWindow(w: {
    schoolId: string;
    vehicleId: string;
    startIso: string;
    endIso: string;
    executionId: string;
    instructorId: string;
    studentId: string;
  }): void {
    this.windows.push(w);
  }

  async findExecutionByVehicleAndTime(params: {
    schoolId: string;
    vehicleId: string;
    timestampIso: string;
  }): Promise<{ executionId: string; instructorId: string; studentId: string } | null> {
    const ts = new Date(params.timestampIso).getTime();
    const hit = this.windows.find(
      (w) =>
        w.schoolId === params.schoolId &&
        w.vehicleId === params.vehicleId &&
        ts >= new Date(w.startIso).getTime() &&
        ts <= new Date(w.endIso).getTime(),
    );
    return hit
      ? {
          executionId: hit.executionId,
          instructorId: hit.instructorId,
          studentId: hit.studentId,
        }
      : null;
  }
}

/**
 * Fake adapter for Phase 10 practised-vehicle history lookup (PENDING_INTEGRATION).
 */
export class FakePractisedVehicleHistoryAdapter implements IPractisedVehicleHistoryPort {
  private readonly history = new Map<string, Array<{ vehicleId: string; completedLessonCount: number }>>();

  setHistory(
    schoolId: string,
    studentId: string,
    entries: Array<{ vehicleId: string; completedLessonCount: number }>,
  ): void {
    this.history.set(`${schoolId}::${studentId}`, [...entries].sort((a, b) => b.completedLessonCount - a.completedLessonCount));
  }

  async getMostPractisedVehiclesForStudent(params: {
    schoolId: string;
    studentId: string;
  }): Promise<readonly { vehicleId: string; completedLessonCount: number }[]> {
    return this.history.get(`${params.schoolId}::${params.studentId}`) ?? [];
  }
}

/**
 * Fake adapter for Phase 14 internal assessment lookup (PENDING_INTEGRATION).
 */
export class FakeInternalAssessmentLookupAdapter implements IInternalAssessmentLookupPort {
  private readonly results = new Map<string, Phase14InternalAssessmentSummaryDto>();

  setLatestAssessment(
    schoolId: string,
    studentId: string,
    enrollmentId: string,
    summary: Phase14InternalAssessmentSummaryDto,
  ): void {
    this.results.set(`${schoolId}::${studentId}::${enrollmentId}`, summary);
  }

  async getLatestInternalAssessment(params: {
    schoolId: string;
    studentId: string;
    enrollmentId: string;
  }): Promise<Phase14InternalAssessmentSummaryDto | null> {
    return (
      this.results.get(
        `${params.schoolId}::${params.studentId}::${params.enrollmentId}`,
      ) ?? null
    );
  }
}

/**
 * Fake adapter for Phase 15 dueBeforeTest payment gate eligibility (PENDING_INTEGRATION).
 */
export class FakePaymentGateEligibilityAdapter implements IPaymentGateEligibilityPort {
  private readonly statuses = new Map<string, DueBeforeTestEligibilityResult>();

  setEligibility(
    schoolId: string,
    studentId: string,
    result: DueBeforeTestEligibilityResult,
  ): void {
    this.statuses.set(`${schoolId}::${studentId}`, result);
  }

  async checkDueBeforeTestEligibility(params: {
    schoolId: string;
    studentId: string;
    enrollmentId: string | null;
  }): Promise<DueBeforeTestEligibilityResult> {
    return (
      this.statuses.get(`${params.schoolId}::${params.studentId}`) ?? {
        hasUnpaidDueBeforeTest: false,
        unpaidAmount: '0.00',
        currency: 'INR',
      }
    );
  }
}
