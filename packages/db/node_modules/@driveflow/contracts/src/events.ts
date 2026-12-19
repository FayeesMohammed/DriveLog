import { EventProcessingStatus, PriorityClass } from './enums.js';
import { BranchContextRequirement } from './context.js';

export interface EventEnvelope<TPayload = Record<string, unknown>> {
  readonly eventId: string;
  readonly eventType: string;
  readonly schemaVersion: number;
  readonly schoolId: string | null;
  readonly branchId: string | null;
  readonly isPlatformEvent: boolean;
  readonly createdAt: string;
  readonly correlationId: string;
  readonly idempotencyKey: string;
  readonly priority: PriorityClass;
  readonly status: EventProcessingStatus;
  readonly retryCount: number;
  readonly nextRetryAt: string | null;
  readonly deadLetteredAt: string | null;
  readonly failureReason: string | null;
  readonly producer: string;
  readonly payload: TPayload;
}

export interface EventFieldRule {
  readonly type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  readonly required: boolean;
}

export interface EventSchemaDefinition {
  readonly eventType: string;
  readonly schemaVersion: number;
  readonly owningPhase: string;
  readonly producer: string;
  readonly consumers: readonly string[];
  readonly priority: PriorityClass;
  readonly requiresSchoolContext: boolean;
  readonly branchContext: BranchContextRequirement;
  readonly deprecated: boolean;
  readonly deprecationNote?: string;
  readonly fields: Record<string, EventFieldRule>;
}

export interface ReminderSchedulePayload {
  readonly reminderKey: string;
  readonly schoolId: string;
  readonly branchId?: string | null;
  readonly recipientRef: string;
  readonly notificationType: string;
  readonly fireAt: string;
  readonly payloadRef: string;
}

export interface ReminderCancelPayload {
  readonly reminderKey: string;
}

export const PHASE1_EVENT_SCHEMAS: readonly EventSchemaDefinition[] = [
  {
    eventType: 'school.created',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'platform-onboarding-service',
    consumers: ['audit-service', 'settings-service'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'OPTIONAL',
    deprecated: false,
    fields: {
      schoolId: { type: 'string', required: true },
      code: { type: 'string', required: true },
      name: { type: 'string', required: true },
      timezone: { type: 'string', required: true },
    },
  },
  {
    eventType: 'school.updated',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'platform-onboarding-service',
    consumers: ['audit-service'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'ABSENT',
    deprecated: false,
    fields: {
      schoolId: { type: 'string', required: true },
      status: { type: 'string', required: true },
    },
  },
  {
    eventType: 'branch.created',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'branch-service',
    consumers: ['audit-service'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'MANDATORY',
    deprecated: false,
    fields: {
      schoolId: { type: 'string', required: true },
      branchId: { type: 'string', required: true },
      name: { type: 'string', required: true },
    },
  },
  {
    eventType: 'branch.updated',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'branch-service',
    consumers: ['audit-service'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'MANDATORY',
    deprecated: false,
    fields: {
      schoolId: { type: 'string', required: true },
      branchId: { type: 'string', required: true },
      status: { type: 'string', required: true },
    },
  },
  {
    eventType: 'user.created',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'identity-service',
    consumers: ['audit-service', 'phase-2-auth'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: false,
    branchContext: 'OPTIONAL',
    deprecated: false,
    fields: {
      userId: { type: 'string', required: true },
      schoolId: { type: 'string', required: false },
      role: { type: 'string', required: true },
    },
  },
  {
    eventType: 'reminder.schedule',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'owning-business-phase',
    consumers: ['scheduler-service', 'phase-17-notifications'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'OPTIONAL',
    deprecated: false,
    fields: {
      reminderKey: { type: 'string', required: true },
      schoolId: { type: 'string', required: true },
      branchId: { type: 'string', required: false },
      recipientRef: { type: 'string', required: true },
      notificationType: { type: 'string', required: true },
      fireAt: { type: 'string', required: true },
      payloadRef: { type: 'string', required: true },
    },
  },
  {
    eventType: 'reminder.cancel',
    schemaVersion: 1,
    owningPhase: 'Phase 1',
    producer: 'owning-business-phase',
    consumers: ['scheduler-service'],
    priority: PriorityClass.NORMAL,
    requiresSchoolContext: true,
    branchContext: 'OPTIONAL',
    deprecated: false,
    fields: {
      reminderKey: { type: 'string', required: true },
    },
  },
];

export const FUTURE_PHASE_EVENT_CATALOG: readonly EventSchemaDefinition[] = [
  { eventType: 'student.created', schemaVersion: 1, owningPhase: 'Phase 4', producer: 'student-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { studentId: { type: 'string', required: true }, schoolId: { type: 'string', required: true } } },
  { eventType: 'guardian.linked', schemaVersion: 1, owningPhase: 'Phase 4', producer: 'student-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { studentId: { type: 'string', required: true }, guardianId: { type: 'string', required: true } } },
  { eventType: 'enrollment.created', schemaVersion: 1, owningPhase: 'Phase 6', producer: 'enrollment-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { enrollmentId: { type: 'string', required: true } } },
  { eventType: 'booking.created', schemaVersion: 1, owningPhase: 'Phase 8', producer: 'booking-service', consumers: ['phase-17-notifications', 'scheduler-service'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { bookingId: { type: 'string', required: true } } },
  { eventType: 'booking.cancelled', schemaVersion: 1, owningPhase: 'Phase 8', producer: 'booking-service', consumers: ['phase-17-notifications', 'scheduler-service'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { bookingId: { type: 'string', required: true } } },
  { eventType: 'lesson.started', schemaVersion: 1, owningPhase: 'Phase 9', producer: 'lesson-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { lessonId: { type: 'string', required: true } } },
  { eventType: 'lesson.completed', schemaVersion: 1, owningPhase: 'Phase 9', producer: 'lesson-service', consumers: ['phase-11-progress', 'phase-15-payroll'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { lessonId: { type: 'string', required: true } } },
  { eventType: 'session.work_recorded', schemaVersion: 1, owningPhase: 'Phase 9', producer: 'session-service', consumers: ['phase-15-payroll'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { sessionId: { type: 'string', required: true } } },
  { eventType: 'vehicle.restricted', schemaVersion: 1, owningPhase: 'Phase 12', producer: 'fleet-service', consumers: ['phase-8-booking', 'phase-17-notifications'], priority: PriorityClass.CRITICAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { vehicleId: { type: 'string', required: true } } },
  { eventType: 'instructor.unavailable', schemaVersion: 1, owningPhase: 'Phase 7', producer: 'instructor-service', consumers: ['phase-8-booking', 'phase-17-notifications'], priority: PriorityClass.CRITICAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { instructorId: { type: 'string', required: true } } },
  { eventType: 'disruption.triggered', schemaVersion: 1, owningPhase: 'Phase 9', producer: 'disruption-service', consumers: ['phase-17-notifications'], priority: PriorityClass.CRITICAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { disruptionId: { type: 'string', required: true } } },
  { eventType: 'resource.restricted', schemaVersion: 1, owningPhase: 'Phase 8', producer: 'resource-service', consumers: ['phase-8-booking'], priority: PriorityClass.CRITICAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { resourceId: { type: 'string', required: true } } },
  { eventType: 'vehicle_expense.recorded', schemaVersion: 1, owningPhase: 'Phase 12', producer: 'fleet-service', consumers: ['phase-10-finance'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'MANDATORY', deprecated: false, fields: { expenseId: { type: 'string', required: true } } },
  { eventType: 'invoice.created', schemaVersion: 1, owningPhase: 'Phase 10', producer: 'billing-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { invoiceId: { type: 'string', required: true } } },
  { eventType: 'payment.received', schemaVersion: 1, owningPhase: 'Phase 10', producer: 'payment-service', consumers: ['phase-17-notifications', 'phase-10-ledger'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { paymentId: { type: 'string', required: true } } },
  { eventType: 'payroll.approved', schemaVersion: 1, owningPhase: 'Phase 15', producer: 'payroll-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { payrollId: { type: 'string', required: true } } },
  { eventType: 'notification.requested', schemaVersion: 1, owningPhase: 'Phase 17', producer: 'phase-17-notifications', consumers: ['phase-17-delivery-worker'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { notificationId: { type: 'string', required: true } } },
  { eventType: 'post_pass.requested', schemaVersion: 1, owningPhase: 'Phase 14', producer: 'test-service', consumers: ['phase-17-notifications'], priority: PriorityClass.NORMAL, requiresSchoolContext: true, branchContext: 'OPTIONAL', deprecated: false, fields: { studentId: { type: 'string', required: true } } },
];
