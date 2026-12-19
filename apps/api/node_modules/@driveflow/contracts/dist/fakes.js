import { SchoolRole } from './enums.js';
import { BASELINE_SELF_SERVICE_PERMISSIONS } from './permission-registry.js';
/**
 * Fake adapter for Phase 2 permission resolution (uses canonical Phase 2 keys).
 */
export class FakePermissionResolverAdapter {
    async resolveEffectivePermissions(params) {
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
/**
 * Fake adapter for Phase 7 instructor assignment lookup (PENDING_INTEGRATION).
 */
export class FakeAssignmentLookupAdapter {
    assignments = new Map();
    setAssignments(schoolId, instructorUserId, studentIds) {
        this.assignments.set(`${schoolId}::${instructorUserId}`, [...studentIds]);
    }
    async getAssignedStudentIds(params) {
        return this.assignments.get(`${params.schoolId}::${params.instructorUserId}`) ?? [];
    }
}
/**
 * Fake adapter for Phase 6 guardian link lookup (PENDING_INTEGRATION).
 */
export class FakeGuardianLinkLookupAdapter {
    links = new Map();
    setLinks(schoolId, guardianUserId, entries) {
        this.links.set(`${schoolId}::${guardianUserId}`, [...entries]);
    }
    async getLinkedStudents(params) {
        const all = this.links.get(`${params.schoolId}::${params.guardianUserId}`) ?? [];
        return all.filter((l) => l.enabled &&
            (!params.requiredFlag || l.flags.includes(params.requiredFlag)));
    }
}
/**
 * Fake adapter for Phase 17 OTP delivery (PENDING_INTEGRATION).
 * Never used in production; Phase 2 startup fails if test OTP mode is enabled in production.
 */
export class FakeOtpDeliveryAdapter {
    sentOtps = [];
    async sendOtp(params) {
        this.sentOtps.push(params);
        return { accepted: true };
    }
}
/**
 * Fake adapter for Phase 17 invitation delivery (PENDING_INTEGRATION).
 */
export class FakeInvitationDeliveryAdapter {
    sentInvitations = [];
    async sendInvitation(params) {
        this.sentInvitations.push(params);
        return { accepted: true };
    }
}
/**
 * Fake adapter for Phase 6 student profile creation/lookup (PENDING_INTEGRATION).
 */
export class FakeStudentProfileAdapter {
    createdStudents = [];
    async findOrCreateStudentFromAdmission(_ctx, input) {
        const existing = this.createdStudents.find((s) => s.schoolId === input.schoolId && s.phoneE164 === input.phoneE164);
        if (existing)
            return { studentId: existing.studentId };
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
export class FakeTrialBookingAdapter {
    requestedTrials = [];
    async requestTrialBooking(_ctx, input) {
        const bookingId = `trk_${this.requestedTrials.length + 1}`;
        this.requestedTrials.push({ bookingId, enquiryId: input.enquiryId });
        return { bookingId };
    }
}
/**
 * Fake adapter for Phase 15 invoice request (PENDING_INTEGRATION).
 */
export class FakeInvoiceRequestAdapter {
    requestedInvoices = [];
    async requestInvoiceForSnapshot(_ctx, input) {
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
export class FakeSessionExecutionLookupAdapter {
    windows = [];
    addExecutionWindow(w) {
        this.windows.push(w);
    }
    async findExecutionByVehicleAndTime(params) {
        const ts = new Date(params.timestampIso).getTime();
        const hit = this.windows.find((w) => w.schoolId === params.schoolId &&
            w.vehicleId === params.vehicleId &&
            ts >= new Date(w.startIso).getTime() &&
            ts <= new Date(w.endIso).getTime());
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
export class FakePractisedVehicleHistoryAdapter {
    history = new Map();
    setHistory(schoolId, studentId, entries) {
        this.history.set(`${schoolId}::${studentId}`, [...entries].sort((a, b) => b.completedLessonCount - a.completedLessonCount));
    }
    async getMostPractisedVehiclesForStudent(params) {
        return this.history.get(`${params.schoolId}::${params.studentId}`) ?? [];
    }
}
/**
 * Fake adapter for Phase 14 internal assessment lookup (PENDING_INTEGRATION).
 */
export class FakeInternalAssessmentLookupAdapter {
    results = new Map();
    setLatestAssessment(schoolId, studentId, enrollmentId, summary) {
        this.results.set(`${schoolId}::${studentId}::${enrollmentId}`, summary);
    }
    async getLatestInternalAssessment(params) {
        return (this.results.get(`${params.schoolId}::${params.studentId}::${params.enrollmentId}`) ?? null);
    }
}
/**
 * Fake adapter for Phase 15 dueBeforeTest payment gate eligibility (PENDING_INTEGRATION).
 */
export class FakePaymentGateEligibilityAdapter {
    statuses = new Map();
    setEligibility(schoolId, studentId, result) {
        this.statuses.set(`${schoolId}::${studentId}`, result);
    }
    async checkDueBeforeTestEligibility(params) {
        return (this.statuses.get(`${params.schoolId}::${params.studentId}`) ?? {
            hasUnpaidDueBeforeTest: false,
            unpaidAmount: '0.00',
            currency: 'INR',
        });
    }
}
//# sourceMappingURL=fakes.js.map