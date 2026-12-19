import { SchoolOperationContext } from '@driveflow/contracts';

export const SCHOOL_OWNED_MODELS = new Set<string>([
  'Branch',
  'SchoolMembership',
  'BranchAssignment',
  'SchoolAdminInvitation',
  'StoredFile',
  'IdempotencyRecord',
  'Setting',
  'UserProfileLink',
  'Role',
  'UserRole',
  'UserPermissionGrant',
  'SecurityPolicy',
  'SoDWaiver',
  'SchoolSetting',
  'BranchSettingOverride',
  'OperatingShift',
  'SchoolHoliday',
  'SessionOutcomeMatrixVersion',
  'LicenceRuleTemplate',
  'LicenceRuleVersion',
  'SettingsAuditLog',
  'CourseCategory',
  'CourseProduct',
  'NextCoursePathway',
  'AddonService',
  'PricingVersion',
  'FeeComponent',
  'PricingSnapshot',
  'Enquiry',
  'EnquiryStatusHistory',
  'FollowUp',
  'TrialRequest',
  'AdmissionApplication',
  'AdmissionSignature',
  'Enrollment',
  'StandalonePurchase',
  'StudentProfile',
  'GuardianProfile',
  'GuardianStudentLink',
  'StudentDocument',
  'DocumentRequirement',
  'InstructorProfile',
  'InstructorQualification',
  'StudentInstructorAssignment',
  'InstructorHandover',
  'InstructorShift',
  'InstructorShiftException',
  'InstructorLeaveRequest',
  'InstructorPayoutAgreement',
  'InstructorPayoutAgreementVersion',
  'InstructorPayoutRateRule',
  'Vehicle',
  'SimulatorResource',
  'VehicleDocument',
  'VehicleChecklist',
  'VehicleInspection',
  'VehicleMaintenance',
  'VehicleBreakdown',
  'VehicleOdometerRecord',
  'VehicleFine',
  'VehicleExpenseReference',
  'Booking',
  'ResourceReservation',
  'EntitlementGrant',
  'EntitlementLedgerEntry',
  'EntitlementReservation',
  'RecurringBookingSeries',
  'BookingWaitlistEntry',
  'BookingDisruption',
  'SessionExecution',
  'GroupAttendanceRecord',
  'SosIncident',
  'CompletedWorkRecord',
  'DrivingProgress',
  'DrivingSkillCategory',
  'DrivingSkillDefinition',
  'DrivingSkillDefinitionVersion',
  'DrivingSkillAssessment',
  'DrivingProgressFeedback',
  'DrivingProgressHistory',
  'TheoryCategory',
  'TheoryTopic',
  'TheoryModule',
  'TheoryLesson',
  'TheoryContentVersion',
  'TheoryQuestion',
  'TheoryQuestionVersion',
  'MockTest',
  'MockTestConfigurationVersion',
  'MockTestAttempt',
  'MockTestAttemptQuestion',
  'TheoryLearningProgress',
  'TheoryTopicProgress',
  'LicenceApplication',
  'LLValidityRecord',
  'LicenceApplicationDocument',
  'LicenceStatusHistory',
  'LicenceReminderLog',
  'InternalDrivingAssessment',
  'OfficialLicenceTest',
  'ExtraLessonRecommendation',
  'PostPassWorkflowLog',
  'TaxProfile',
  'Invoice',
  'InvoiceLineItem',
  'InstalmentScheduleItem',
  'Payment',
  'Receipt',
  'PaymentAllocation',
  'CreditNote',
  'GovernmentFeeRemittance',
  'PayeeReference',
  'Disbursement',
  'OpeningBalanceMigrationRecord',
  'PayableBatch',
  'PayrollEntry',
  'PayrollLineItem',
  'PayrollDeductionProposal',
  'NotificationTemplate',
  'NotificationPreference',
  'Notification',
  'NotificationDeliveryAttempt',
  'ScheduledReminderJob',
  'SharedAnalyticsSnapshot',
  'ReportExportAudit',
  'MigrationOrchestrationBatch',
  'MigrationStagingRow',
]);

export class TenantIsolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TenantIsolationError';
  }
}

export interface TenantScopedArgs {
  where?: Record<string, unknown>;
  data?: Record<string, unknown> | Array<Record<string, unknown>>;
}

/**
 * Enforces schoolId scoping on Prisma-style operations for school-owned models.
 * Blocks cross-school reads, creates, updates, deletes, bulk ops, and nested writes.
 */
export function enforceTenantQueryArgs(
  model: string,
  operation: string,
  args: TenantScopedArgs,
  ctx: SchoolOperationContext,
): TenantScopedArgs {
  if (!SCHOOL_OWNED_MODELS.has(model)) {
    return args;
  }

  if (!ctx.schoolId) {
    throw new TenantIsolationError(
      `Missing schoolId in OperationContext for school-owned model ${model}`,
    );
  }

  const nextArgs: TenantScopedArgs = { ...args };

  if (
    operation === 'findUnique' ||
    operation === 'findUniqueOrThrow' ||
    operation === 'findFirst' ||
    operation === 'findFirstOrThrow' ||
    operation === 'findMany' ||
    operation === 'count' ||
    operation === 'aggregate' ||
    operation === 'groupBy' ||
    operation === 'update' ||
    operation === 'updateMany' ||
    operation === 'delete' ||
    operation === 'deleteMany'
  ) {
    const existingWhere = (nextArgs.where ?? {}) as Record<string, unknown>;
    if (
      existingWhere.schoolId !== undefined &&
      existingWhere.schoolId !== ctx.schoolId
    ) {
      throw new TenantIsolationError(
        `Cross-school ${operation} blocked on ${model}: requested schoolId does not match context`,
      );
    }
    nextArgs.where = { ...existingWhere, schoolId: ctx.schoolId };
  }

  if (operation === 'create' || operation === 'createMany' || operation === 'update' || operation === 'updateMany') {
    if (Array.isArray(nextArgs.data)) {
      nextArgs.data = nextArgs.data.map((item) => validateAndStampData(model, item, ctx));
    } else if (nextArgs.data) {
      nextArgs.data = validateAndStampData(model, nextArgs.data, ctx);
    }
  }

  return nextArgs;
}

function validateAndStampData(
  model: string,
  data: Record<string, unknown>,
  ctx: SchoolOperationContext,
): Record<string, unknown> {
  if (data.schoolId !== undefined && data.schoolId !== ctx.schoolId) {
    throw new TenantIsolationError(
      `Cross-school write blocked on ${model}: data.schoolId does not match context`,
    );
  }
  return { ...data, schoolId: ctx.schoolId };
}
