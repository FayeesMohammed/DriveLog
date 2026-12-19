import {
  PermissionAudience,
  PermissionRisk,
  PermissionStatus,
  ScopeKind,
} from './enums.js';

export const ALLOWED_PERMISSION_VERBS = new Set<string>([
  'VIEW',
  'CREATE',
  'EDIT',
  'ARCHIVE',
  'PUBLISH',
  'DEACTIVATE',
  'MANAGE',
  'APPROVE',
  'VERIFY',
  'REQUEST',
  'ISSUE',
  'VOID',
  'RECORD',
  'COLLECT',
  'ALLOCATE',
  'REVERSE',
  'REMIT',
  'RECONCILE',
  'EXECUTE',
  'EXPORT',
  'SHARE',
  'SEND',
  'TRIGGER',
  'OVERRIDE',
  'ADJUST',
  'REPORT',
  'RESET',
  'REVOKE',
  'UPLOAD',
  'CAPTURE',
  'CONVERT',
  'MERGE',
  'RETIRE',
  'CLEAR',
  'COMPLETE',
  'START',
  'ACTIVATE',
  'SUSPEND',
  'ASSIGN',
  'INVITE',
  'CONFIRM',
  'CANCEL',
  'RESCHEDULE',
  'AMEND',
  'RECOMMEND',
  'CORRECT',
  'PERFORM',
  'SUBMIT',
  'ACKNOWLEDGE',
  'MAKE',
  'TAKE',
  'RESPOND',
]);

export interface PermissionDefinition {
  readonly key: string;
  readonly displayName: string;
  readonly description: string;
  readonly module: string;
  readonly owningPhase: string;
  readonly audience: PermissionAudience;
  readonly allowedScopeKinds: readonly ScopeKind[];
  readonly risk: PermissionRisk;
  readonly sensitive: boolean;
  readonly requiresSeparationOfDuties: boolean;
  readonly assignableToCustomRoles: boolean;
  readonly status: PermissionStatus;
  readonly replacedBy: string | null;
  readonly introducedIn: string;
}

type PermTuple = readonly [
  key: string,
  module: string,
  owningPhase: string,
  audience: PermissionAudience,
  scopes: readonly ScopeKind[],
  risk: PermissionRisk,
  sensitive: boolean,
  sod: boolean,
  customAssignable: boolean,
  description?: string,
];

function def(t: PermTuple): PermissionDefinition {
  const [
    key,
    module,
    owningPhase,
    audience,
    allowedScopeKinds,
    risk,
    sensitive,
    requiresSeparationOfDuties,
    assignableToCustomRoles,
    desc,
  ] = t;
  const displayName = key
    .replace(/^CAN_/, '')
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return {
    key,
    displayName,
    description: desc ?? `${displayName} in ${module}`,
    module,
    owningPhase,
    audience,
    allowedScopeKinds,
    risk,
    sensitive,
    requiresSeparationOfDuties,
    assignableToCustomRoles,
    status: PermissionStatus.ACTIVE,
    replacedBy: null,
    introducedIn: 'Phase 2',
  };
}

const P = PermissionAudience.PLATFORM;
const S = PermissionAudience.STAFF;
const SS = PermissionAudience.SELF_SERVICE;

const SB = [ScopeKind.SCHOOL, ScopeKind.BRANCH] as const;
const SBA = [ScopeKind.SCHOOL, ScopeKind.BRANCH, ScopeKind.ASSIGNED] as const;
const SBL = [ScopeKind.SCHOOL, ScopeKind.BRANCH, ScopeKind.LINKED] as const;
const SBAL = [ScopeKind.SCHOOL, ScopeKind.BRANCH, ScopeKind.ASSIGNED, ScopeKind.LINKED] as const;
const OL = [ScopeKind.OWN, ScopeKind.LINKED] as const;
const O = [ScopeKind.OWN] as const;

const L = PermissionRisk.LOW;
const M = PermissionRisk.MEDIUM;
const H = PermissionRisk.HIGH;
const C = PermissionRisk.CRITICAL;

export const CANONICAL_PERMISSIONS: readonly PermissionDefinition[] = [
  // Platform (PLATFORM, all ★ -> customAssignable: false)
  def(['CAN_VIEW_SCHOOLS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], L, false, false, false]),
  def(['CAN_CREATE_SCHOOLS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], H, false, false, false]),
  def(['CAN_EDIT_SCHOOLS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], M, false, false, false]),
  def(['CAN_ACTIVATE_SCHOOLS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], H, false, false, false]),
  def(['CAN_SUSPEND_SCHOOLS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], H, false, false, false]),
  def(['CAN_ASSIGN_SCHOOL_ADMINISTRATORS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], C, true, false, false]),
  def(['CAN_MANAGE_PLATFORM_ADMINISTRATORS', 'Platform', 'Phase 2', P, [ScopeKind.SCHOOL], C, true, true, false]),
  def(['CAN_MANAGE_PLATFORM_SETTINGS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], H, false, false, false]),
  def(['CAN_VIEW_PLATFORM_AUDIT_LOGS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], H, true, false, false]),
  def(['CAN_REQUEST_EXCEPTIONAL_ACCESS', 'Platform', 'Phase 2', P, [ScopeKind.SCHOOL], C, true, false, false]),
  def(['CAN_APPROVE_EXCEPTIONAL_ACCESS', 'Platform', 'Phase 2', P, [ScopeKind.SCHOOL], C, true, true, false]),
  def(['CAN_MANAGE_BACKUPS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], C, true, false, false]),
  def(['CAN_VIEW_SYSTEM_HEALTH', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], L, false, false, false]),
  def(['CAN_MANAGE_SYSTEM_OPERATIONS', 'Platform', 'Phase 1', P, [ScopeKind.SCHOOL], C, true, false, false]),

  // Users and access (STAFF)
  def(['CAN_VIEW_USERS', 'Users & Access', 'Phase 2', S, SB, L, false, false, true]),
  def(['CAN_CREATE_USERS', 'Users & Access', 'Phase 2', S, SB, H, true, false, true]),
  def(['CAN_EDIT_USERS', 'Users & Access', 'Phase 2', S, SB, M, false, false, true]),
  def(['CAN_INVITE_USERS', 'Users & Access', 'Phase 2', S, SB, M, false, false, true]),
  def(['CAN_DEACTIVATE_USERS', 'Users & Access', 'Phase 2', S, SB, H, true, false, true, 'Deactivation, suspension and reactivation']),
  def(['CAN_RESET_USER_CREDENTIALS', 'Users & Access', 'Phase 2', S, SB, H, true, false, true]),
  def(['CAN_REVOKE_USER_SESSIONS', 'Users & Access', 'Phase 2', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_ROLES', 'Users & Access', 'Phase 2', S, SB, H, true, false, true, 'Define and edit roles']),
  def(['CAN_ASSIGN_PERMISSIONS', 'Users & Access', 'Phase 2', S, SB, C, true, true, true]),
  def(['CAN_MANAGE_BRANCH_ACCESS', 'Users & Access', 'Phase 2', S, SB, H, true, false, true]),
  def(['CAN_VIEW_ACCESS_AUDIT_LOGS', 'Users & Access', 'Phase 2', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_SECURITY_POLICY', 'Users & Access', 'Phase 2', S, [ScopeKind.SCHOOL], C, true, false, false, 'Security policy and SoD waivers']),

  // School and branch (STAFF)
  def(['CAN_VIEW_SCHOOL_SETTINGS', 'School & Branch', 'Phase 3', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_SCHOOL_SETTINGS', 'School & Branch', 'Phase 3', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_MANAGE_BRANCH_SETTINGS', 'School & Branch', 'Phase 3', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_LICENCE_RULES', 'School & Branch', 'Phase 3', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_CONFIRM_LICENCE_RULES', 'School & Branch', 'Phase 3', S, [ScopeKind.SCHOOL], C, true, true, true]),
  def(['CAN_VIEW_BRANCHES', 'School & Branch', 'Phase 1', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_BRANCHES', 'School & Branch', 'Phase 1', S, SB, H, true, false, true]),

  // Enquiries and admissions (STAFF)
  def(['CAN_VIEW_ENQUIRIES', 'Enquiries & Admissions', 'Phase 4', S, SB, L, false, false, true]),
  def(['CAN_CREATE_ENQUIRIES', 'Enquiries & Admissions', 'Phase 4', S, SB, L, false, false, true]),
  def(['CAN_EDIT_ENQUIRIES', 'Enquiries & Admissions', 'Phase 4', S, SB, L, false, false, true]),
  def(['CAN_ASSIGN_ENQUIRIES', 'Enquiries & Admissions', 'Phase 4', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_FOLLOWUPS', 'Enquiries & Admissions', 'Phase 4', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_TRIALS', 'Enquiries & Admissions', 'Phase 4', S, SB, M, false, false, true]),
  def(['CAN_CONVERT_ENQUIRIES', 'Enquiries & Admissions', 'Phase 4', S, SB, M, false, false, true]),
  def(['CAN_VIEW_ADMISSIONS', 'Enquiries & Admissions', 'Phase 4', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_ADMISSIONS', 'Enquiries & Admissions', 'Phase 4', S, SB, M, false, false, true]),
  def(['CAN_APPROVE_ADMISSIONS', 'Enquiries & Admissions', 'Phase 4', S, SB, M, false, false, true, 'Approve and reject admissions']),
  def(['CAN_CAPTURE_SIGNATURES', 'Enquiries & Admissions', 'Phase 4', S, SB, H, true, false, true]),
  def(['CAN_VIEW_SIGNATURES', 'Enquiries & Admissions', 'Phase 4', S, SB, H, true, false, true]),

  // Students, guardians and documents (STAFF)
  def(['CAN_VIEW_STUDENTS', 'Students & Guardians', 'Phase 6', S, SBAL, L, false, false, true]),
  def(['CAN_CREATE_STUDENTS', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_EDIT_STUDENTS', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_ARCHIVE_STUDENTS', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_MERGE_STUDENTS', 'Students & Guardians', 'Phase 6', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_VIEW_GUARDIAN_DETAILS', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_GUARDIAN_RELATIONSHIPS', 'Students & Guardians', 'Phase 6', S, SB, H, true, false, true]),
  def(['CAN_VIEW_EMERGENCY_CONTACTS', 'Students & Guardians', 'Phase 6', S, SB, H, true, false, true]),
  def(['CAN_VIEW_STUDENT_NOTES', 'Students & Guardians', 'Phase 6', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_STUDENT_NOTES', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_VIEW_STUDENT_DOCUMENTS', 'Students & Guardians', 'Phase 6', S, SB, H, true, false, true]),
  def(['CAN_UPLOAD_STUDENT_DOCUMENTS', 'Students & Guardians', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_VERIFY_DOCUMENTS', 'Students & Guardians', 'Phase 6', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_DOCUMENT_REQUIREMENTS', 'Students & Guardians', 'Phase 6', S, [ScopeKind.SCHOOL], M, false, false, true]),

  // Courses, purchases and enrollments (STAFF)
  def(['CAN_VIEW_COURSES', 'Courses & Enrollments', 'Phase 5', S, SB, L, false, false, true]),
  def(['CAN_CREATE_COURSES', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_EDIT_COURSES', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_PUBLISH_COURSES', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_ARCHIVE_COURSES', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_PACKAGES', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_STANDALONE_PRODUCTS', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_ADDONS', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_COURSE_PRICING', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_MANAGE_DISCOUNTS', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_MANAGE_COURSE_PATHWAYS', 'Courses & Enrollments', 'Phase 5', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_CREATE_PURCHASES', 'Courses & Enrollments', 'Phase 6', S, SB, M, false, false, true]),
  def(['CAN_VIEW_ENROLLMENTS', 'Courses & Enrollments', 'Phase 6', S, SB, L, false, false, true, 'Enrollments and purchases']),
  def(['CAN_MANAGE_ENROLLMENTS', 'Courses & Enrollments', 'Phase 6', S, SB, M, false, false, true]),

  // Instructors (STAFF)
  def(['CAN_VIEW_INSTRUCTORS', 'Instructors', 'Phase 7', S, SB, L, false, false, true]),
  def(['CAN_CREATE_INSTRUCTORS', 'Instructors', 'Phase 7', S, SB, M, false, false, true]),
  def(['CAN_EDIT_INSTRUCTORS', 'Instructors', 'Phase 7', S, SB, M, false, false, true]),
  def(['CAN_VERIFY_INSTRUCTOR_QUALIFICATIONS', 'Instructors', 'Phase 7', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_INSTRUCTOR_SHIFTS', 'Instructors', 'Phase 7', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_INSTRUCTOR_LEAVE', 'Instructors', 'Phase 7', S, SB, M, false, false, true]),
  def(['CAN_APPROVE_INSTRUCTOR_LEAVE', 'Instructors', 'Phase 7', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_INSTRUCTOR_ASSIGNMENTS', 'Instructors', 'Phase 7', S, SB, M, false, false, true, 'Assignments, handovers and substitutes']),
  def(['CAN_VIEW_PAYOUT_AGREEMENTS', 'Instructors', 'Phase 7', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_PAYOUT_AGREEMENTS', 'Instructors', 'Phase 7', S, SB, C, true, true, true]),
  def(['CAN_APPROVE_PAYOUT_AGREEMENTS', 'Instructors', 'Phase 7', S, SB, C, true, true, true]),

  // Fleet and simulators (STAFF)
  def(['CAN_VIEW_FLEET', 'Fleet & Simulators', 'Phase 12', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_FLEET', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true, 'Includes branch transfer']),
  def(['CAN_RETIRE_VEHICLES', 'Fleet & Simulators', 'Phase 12', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_VEHICLE_DOCUMENTS', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_VERIFY_VEHICLE_DOCUMENTS', 'Fleet & Simulators', 'Phase 12', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_VEHICLE_MAINTENANCE', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_CLEAR_VEHICLE_FOR_SERVICE', 'Fleet & Simulators', 'Phase 12', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_CHECKLISTS', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_COMPLETE_INSPECTIONS', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_REPORT_VEHICLE_BREAKDOWNS', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_VEHICLE_EXPENSES', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_VEHICLE_USAGE', 'Fleet & Simulators', 'Phase 12', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_VEHICLE_FINES', 'Fleet & Simulators', 'Phase 12', S, SB, H, true, false, true]),
  def(['CAN_VIEW_SIMULATORS', 'Fleet & Simulators', 'Phase 12', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_SIMULATORS', 'Fleet & Simulators', 'Phase 12', S, SB, M, false, false, true]),

  // Scheduling and entitlements (STAFF)
  def(['CAN_VIEW_BOOKINGS', 'Scheduling & Entitlements', 'Phase 8', S, SBA, L, false, false, true]),
  def(['CAN_CREATE_BOOKINGS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_EDIT_BOOKINGS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_CANCEL_BOOKINGS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_RESCHEDULE_BOOKINGS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_WAITLIST', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_GROUP_SESSIONS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_TEST_VEHICLE_RESERVATIONS', 'Scheduling & Entitlements', 'Phase 8', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_DISRUPTIONS', 'Scheduling & Entitlements', 'Phase 8', S, SB, H, true, false, true, 'Disruption cases and bulk reassignment']),
  def(['CAN_MANAGE_BOOKING_PREFERENCES', 'Scheduling & Entitlements', 'Phase 8', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_PICKUP_LOCATIONS', 'Scheduling & Entitlements', 'Phase 8', S, SB, L, false, false, true]),
  def(['CAN_OVERRIDE_BOOKING_POLICY', 'Scheduling & Entitlements', 'Phase 8', S, SB, H, true, false, true]),
  def(['CAN_VIEW_ENTITLEMENTS', 'Scheduling & Entitlements', 'Phase 6', S, SB, L, false, false, true]),
  def(['CAN_ADJUST_ENTITLEMENTS', 'Scheduling & Entitlements', 'Phase 6', S, SB, H, true, false, true]),

  // Lesson operations and safety (STAFF)
  def(['CAN_VIEW_LESSON_OPERATIONS', 'Lessons & Safety', 'Phase 9', S, SBA, L, false, false, true]),
  def(['CAN_START_LESSONS', 'Lessons & Safety', 'Phase 9', S, SBA, M, false, false, true, 'Start, pause, resume and interrupt; never bypasses critical safety']),
  def(['CAN_COMPLETE_LESSONS', 'Lessons & Safety', 'Phase 9', S, SBA, M, false, false, true]),
  def(['CAN_RECORD_ATTENDANCE', 'Lessons & Safety', 'Phase 9', S, SBA, M, false, false, true]),
  def(['CAN_VERIFY_LESSON_COMPLETION', 'Lessons & Safety', 'Phase 9', S, SB, M, false, false, true]),
  def(['CAN_OVERRIDE_LESSON_READINESS', 'Lessons & Safety', 'Phase 9', S, SB, H, true, false, true]),
  def(['CAN_AMEND_SESSION_RECORDS', 'Lessons & Safety', 'Phase 9', S, SB, H, true, false, true]),
  def(['CAN_TRIGGER_SOS', 'Lessons & Safety', 'Phase 9', S, SB, M, false, false, true]),
  def(['CAN_REPORT_SAFETY_INCIDENTS', 'Lessons & Safety', 'Phase 9', S, SB, M, false, false, true]),
  def(['CAN_VIEW_SAFETY_INCIDENTS', 'Lessons & Safety', 'Phase 9', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_SAFETY_INCIDENTS', 'Lessons & Safety', 'Phase 9', S, SB, H, true, false, true]),

  // Driving progress and internal assessment (STAFF)
  def(['CAN_VIEW_DRIVING_PROGRESS', 'Driving Progress', 'Phase 11', S, SBAL, L, false, false, true]),
  def(['CAN_MANAGE_SKILL_CATALOGUE', 'Driving Progress', 'Phase 11', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_SKILL_ASSESSMENTS', 'Driving Progress', 'Phase 11', S, SBA, M, false, false, true]),
  def(['CAN_MANAGE_INSTRUCTOR_FEEDBACK', 'Driving Progress', 'Phase 11', S, SBA, M, false, false, true]),
  def(['CAN_VIEW_LEARNER_READINESS', 'Driving Progress', 'Phase 11', S, SBA, L, false, false, true]),
  def(['CAN_MANAGE_INTERNAL_ASSESSMENTS', 'Driving Progress', 'Phase 11', S, SB, M, false, false, true]),
  def(['CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS', 'Driving Progress', 'Phase 11', S, SBA, M, false, false, true]),
  def(['CAN_VIEW_INTERNAL_ASSESSMENTS', 'Driving Progress', 'Phase 11', S, SBA, L, false, false, true]),
  def(['CAN_RECOMMEND_EXTRA_LESSONS', 'Driving Progress', 'Phase 11', S, SBA, M, false, false, true]),

  // Theory (STAFF)
  def(['CAN_MANAGE_THEORY_CONTENT', 'Theory', 'Phase 13', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_QUESTION_BANK', 'Theory', 'Phase 13', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_MANAGE_MOCK_TESTS', 'Theory', 'Phase 13', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_THEORY_SESSIONS', 'Theory', 'Phase 13', S, SB, M, false, false, true]),
  def(['CAN_VIEW_THEORY_PROGRESS', 'Theory', 'Phase 13', S, SBAL, L, false, false, true]),
  def(['CAN_VIEW_MOCK_TEST_RESULTS', 'Theory', 'Phase 13', S, SB, L, false, false, true]),

  // Licence and official tests (STAFF)
  def(['CAN_VIEW_LICENCE_APPLICATIONS', 'Licence & Tests', 'Phase 14', S, SBA, L, false, false, true]),
  def(['CAN_MANAGE_LICENCE_APPLICATIONS', 'Licence & Tests', 'Phase 14', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_LICENCE_DOCUMENTS', 'Licence & Tests', 'Phase 14', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_RTO_TRACKING', 'Licence & Tests', 'Phase 14', S, SB, M, false, false, true]),
  def(['CAN_RECORD_LICENCE_ISSUANCE', 'Licence & Tests', 'Phase 14', S, SB, H, true, false, true]),
  def(['CAN_CORRECT_LICENCE_VALIDITY', 'Licence & Tests', 'Phase 14', S, SB, H, true, false, true]),
  def(['CAN_VIEW_DRIVING_TESTS', 'Licence & Tests', 'Phase 14', S, SBA, L, false, false, true]),
  def(['CAN_MANAGE_DRIVING_TESTS', 'Licence & Tests', 'Phase 14', S, SB, M, false, false, true]),
  def(['CAN_RECORD_OFFICIAL_TEST_RESULTS', 'Licence & Tests', 'Phase 14', S, SB, H, true, false, true]),
  def(['CAN_OVERRIDE_TEST_PAYMENT_GATE', 'Licence & Tests', 'Phase 14', S, SB, C, true, false, true]),
  def(['CAN_OVERRIDE_LICENCE_WAIT_PERIOD', 'Licence & Tests', 'Phase 13', S, [ScopeKind.SCHOOL], C, true, false, true, 'Exceptional audited override of DL wait period']),

  // Financial (STAFF)
  def(['CAN_VIEW_STUDENT_BALANCES', 'Financial', 'Phase 10', S, SB, L, false, false, true, 'Balances and invoice status only']),
  def(['CAN_VIEW_FINANCIAL_RECORDS', 'Financial', 'Phase 10', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_INVOICES', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_ISSUE_INVOICES', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_VOID_INVOICES', 'Financial', 'Phase 10', S, SB, C, true, true, true]),
  def(['CAN_COLLECT_PAYMENTS', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_VERIFY_PAYMENTS', 'Financial', 'Phase 10', S, SB, H, false, true, true]),
  def(['CAN_ALLOCATE_PAYMENTS', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_REVERSE_ALLOCATIONS', 'Financial', 'Phase 10', S, SB, C, true, true, true]),
  def(['CAN_REQUEST_REFUNDS', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_APPROVE_REFUNDS', 'Financial', 'Phase 10', S, SB, C, true, true, true]),
  def(['CAN_ISSUE_CREDIT_NOTES', 'Financial', 'Phase 10', S, SB, C, true, true, true]),
  def(['CAN_MANAGE_FINANCIAL_ADJUSTMENTS', 'Financial', 'Phase 10', S, SB, C, true, true, true]),
  def(['CAN_RECORD_EXPENSES', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_APPROVE_EXPENSES', 'Financial', 'Phase 10', S, SB, H, false, true, true]),
  def(['CAN_MANAGE_OUTGOING_PAYMENTS', 'Financial', 'Phase 15', S, SB, H, true, false, true]),
  def(['CAN_APPROVE_OUTGOING_PAYMENTS', 'Financial', 'Phase 15', S, SB, C, true, true, true]),
  def(['CAN_REMIT_GOVERNMENT_FEES', 'Financial', 'Phase 10', S, SB, H, true, false, true]),
  def(['CAN_PERFORM_RECONCILIATION', 'Financial', 'Phase 10', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_OPENING_BALANCES', 'Financial', 'Phase 10', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_APPROVE_OPENING_BALANCES', 'Financial', 'Phase 10', S, [ScopeKind.SCHOOL], C, true, true, true]),
  def(['CAN_MANAGE_FINANCIAL_CONFIGURATION', 'Financial', 'Phase 10', S, [ScopeKind.SCHOOL], C, true, false, true]),
  def(['CAN_VIEW_FINANCIAL_REPORTS', 'Financial', 'Phase 10', S, SB, H, true, false, true]),
  def(['CAN_VIEW_TAX_REPORTS', 'Financial', 'Phase 10', S, SB, H, true, false, true]),

  // Payroll (STAFF)
  def(['CAN_VIEW_PAYROLL', 'Payroll', 'Phase 16', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_PAYROLL', 'Payroll', 'Phase 16', S, SB, C, true, true, true, 'Calculation and preparation']),
  def(['CAN_MANAGE_PAYROLL_ADJUSTMENTS', 'Payroll', 'Phase 16', S, SB, C, true, true, true]),
  def(['CAN_APPROVE_PAYROLL', 'Payroll', 'Phase 16', S, SB, C, true, true, true]),
  def(['CAN_SUBMIT_DISBURSEMENTS', 'Payroll', 'Phase 16', S, SB, C, true, true, true]),

  // Notifications and communication (STAFF)
  def(['CAN_MANAGE_NOTIFICATION_TEMPLATES', 'Notifications', 'Phase 17', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_MANAGE_NOTIFICATION_SETTINGS', 'Notifications', 'Phase 17', S, SB, M, false, false, true]),
  def(['CAN_MANAGE_NOTIFICATION_PROVIDERS', 'Notifications', 'Phase 17', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_VIEW_DELIVERY_LOGS', 'Notifications', 'Phase 17', S, SB, L, false, false, true]),
  def(['CAN_SEND_MANUAL_COMMUNICATIONS', 'Notifications', 'Phase 17', S, SB, M, false, false, true]),
  def(['CAN_SEND_BULK_NOTIFICATIONS', 'Notifications', 'Phase 17', S, SB, M, false, false, true]),
  def(['CAN_VIEW_COMMUNICATION_HISTORY', 'Notifications', 'Phase 17', S, SB, H, true, false, true]),

  // Analytics and reporting (STAFF)
  def(['CAN_VIEW_DASHBOARD', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_OWNER_DASHBOARD', 'Analytics & Reporting', 'Phase 18', S, [ScopeKind.SCHOOL], H, true, false, true]),
  def(['CAN_VIEW_STUDENT_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_ADMISSION_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_LESSON_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_INSTRUCTOR_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_FLEET_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_LICENCE_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_ASSESSMENT_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_TEST_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_FINANCIAL_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, H, true, false, true]),
  def(['CAN_VIEW_PAYROLL_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, H, true, false, true]),
  def(['CAN_VIEW_NOTIFICATION_ANALYTICS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_VIEW_OPERATIONAL_ALERTS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_ACKNOWLEDGE_ALERTS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_MANAGE_SAVED_REPORTS', 'Analytics & Reporting', 'Phase 18', S, SB, L, false, false, true]),
  def(['CAN_EXPORT_REPORTS', 'Analytics & Reporting', 'Phase 18', S, SB, H, true, false, true]),
  def(['CAN_SHARE_REPORTS', 'Analytics & Reporting', 'Phase 18', S, SB, H, true, false, true]),
  def(['CAN_MANAGE_SCHEDULED_REPORTS', 'Analytics & Reporting', 'Phase 18', S, SB, M, false, false, true]),

  // Data migration (STAFF)
  def(['CAN_VIEW_MIGRATION', 'Data Migration', 'Phase 19', S, [ScopeKind.SCHOOL], M, false, false, true]),
  def(['CAN_EXECUTE_MIGRATION', 'Data Migration', 'Phase 19', S, [ScopeKind.SCHOOL], C, true, true, true]),
  def(['CAN_APPROVE_MIGRATION', 'Data Migration', 'Phase 19', S, [ScopeKind.SCHOOL], C, true, true, true]),

  // Self-service (SELF_SERVICE, all ★ -> customAssignable: false)
  def(['CAN_VIEW_OWN_PROFILE', 'Self-Service', 'Phase 2', SS, OL, L, false, false, false]),
  def(['CAN_VIEW_OWN_TRAINING', 'Self-Service', 'Phase 2', SS, OL, L, false, false, false]),
  def(['CAN_VIEW_OWN_FINANCIALS', 'Self-Service', 'Phase 10', SS, OL, L, false, false, false]),
  def(['CAN_MAKE_OWN_PAYMENTS', 'Self-Service', 'Phase 10', SS, OL, M, false, false, false]),
  def(['CAN_VIEW_OWN_DOCUMENTS', 'Self-Service', 'Phase 6', SS, OL, L, false, false, false]),
  def(['CAN_UPLOAD_OWN_DOCUMENTS', 'Self-Service', 'Phase 6', SS, OL, M, false, false, false]),
  def(['CAN_CREATE_SELF_BOOKINGS', 'Self-Service', 'Phase 8', SS, OL, M, false, false, false]),
  def(['CAN_MANAGE_OWN_BOOKINGS', 'Self-Service', 'Phase 8', SS, OL, M, false, false, false]),
  def(['CAN_MANAGE_OWN_PREFERENCES', 'Self-Service', 'Phase 8', SS, OL, L, false, false, false]),
  def(['CAN_TAKE_MOCK_TESTS', 'Self-Service', 'Phase 13', SS, OL, L, false, false, false]),
  def(['CAN_RESPOND_TO_RECOMMENDATIONS', 'Self-Service', 'Phase 11', SS, OL, L, false, false, false]),
  def(['CAN_ACKNOWLEDGE_OWN_LESSONS', 'Self-Service', 'Phase 9', SS, OL, L, false, false, false]),
  def(['CAN_VIEW_NOTIFICATIONS', 'Self-Service', 'Phase 17', SS, OL, L, false, false, false]),
  def(['CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES', 'Self-Service', 'Phase 17', SS, OL, L, false, false, false]),
  def(['CAN_VIEW_OWN_SCHEDULE', 'Self-Service', 'Phase 7', SS, O, L, false, false, false]),
  def(['CAN_MANAGE_OWN_LEAVE', 'Self-Service', 'Phase 7', SS, O, M, false, false, false]),
  def(['CAN_VIEW_OWN_PAYSLIP', 'Self-Service', 'Phase 16', SS, O, L, false, false, false]),
  def(['CAN_VIEW_OWN_PAYOUT_AGREEMENT', 'Self-Service', 'Phase 7', SS, O, L, false, false, false]),
];

export interface DeprecatedPermissionEntry {
  readonly oldKey: string;
  readonly status: PermissionStatus.DEPRECATED | PermissionStatus.REMOVED;
  readonly replacedBy: string | null;
  readonly note: string;
}

export const DEPRECATED_AND_REMOVED_PERMISSIONS: readonly DeprecatedPermissionEntry[] = [
  { oldKey: 'CAN_MANAGE_VEHICLES', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_MANAGE_FLEET', note: 'Alias' },
  { oldKey: 'CAN_VERIFY_STUDENT_DOCUMENTS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_VERIFY_DOCUMENTS', note: 'Alias' },
  { oldKey: 'CAN_REPORT_BREAKDOWNS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_REPORT_VEHICLE_BREAKDOWNS', note: 'Alias' },
  { oldKey: 'CAN_BULK_REASSIGN_BOOKINGS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_MANAGE_DISRUPTIONS', note: 'Alias' },
  { oldKey: 'CAN_MANAGE_INSTRUCTOR_AVAILABILITY', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_MANAGE_INSTRUCTOR_SHIFTS', note: 'Alias' },
  { oldKey: 'CAN_MANAGE_SCHOOLS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_VIEW_SCHOOLS', note: 'Split into CAN_VIEW_SCHOOLS + CAN_EDIT_SCHOOLS (platform only)' },
  { oldKey: 'CAN_VIEW_DRIVING_ASSESSMENTS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_VIEW_DRIVING_PROGRESS', note: 'Split into CAN_VIEW_DRIVING_PROGRESS + CAN_VIEW_INTERNAL_ASSESSMENTS' },
  { oldKey: 'CAN_MANAGE_DRIVING_ASSESSMENTS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_MANAGE_SKILL_ASSESSMENTS', note: 'Split into CAN_MANAGE_SKILL_ASSESSMENTS + CAN_MANAGE_INTERNAL_ASSESSMENTS' },
  { oldKey: 'CAN_VIEW_ANALYTICS', status: PermissionStatus.DEPRECATED, replacedBy: 'CAN_VIEW_DASHBOARD', note: 'Split into per-domain analytics keys' },
  { oldKey: 'CAN_ACT_AS_EXAMINER', status: PermissionStatus.REMOVED, replacedBy: 'CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS', note: 'Removed' },
  { oldKey: 'CAN_USE_AI_FEATURES', status: PermissionStatus.REMOVED, replacedBy: null, note: 'Removed' },
  { oldKey: 'CAN_MANAGE_AI_SETTINGS', status: PermissionStatus.REMOVED, replacedBy: null, note: 'Removed' },
  { oldKey: 'CAN_VIEW_AI_USAGE', status: PermissionStatus.REMOVED, replacedBy: null, note: 'Removed' },
];

export const BASELINE_SELF_SERVICE_PERMISSIONS = [
  'CAN_VIEW_OWN_PROFILE',
  'CAN_VIEW_NOTIFICATIONS',
  'CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES',
] as const;

export const PERMISSION_BY_KEY = new Map<string, PermissionDefinition>(
  CANONICAL_PERMISSIONS.map((p) => [p.key, p]),
);

export const DEPRECATED_BY_KEY = new Map<string, DeprecatedPermissionEntry>(
  DEPRECATED_AND_REMOVED_PERMISSIONS.map((d) => [d.oldKey, d]),
);
