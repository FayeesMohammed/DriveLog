import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  DEFAULT_SCHOOL_ID,
  getSupabaseConfig,
  loadEnvLocal,
  PersistentAuthStore,
  signSessionCookie,
  verifySessionCookie,
  callAiDrivingCoach,
  generateAiMockTestQuestions,
} from './auth-and-ai.mjs';
import {
  calculateDrivingRoute,
  geocodeAddress,
  reverseGeocode,
  TrackingSessionStore,
} from './tracking-service.mjs';
loadEnvLocal();
const authStore = new PersistentAuthStore();
const trackingStore = new TrackingSessionStore();

const gpsTrackingState = {
  baseLat: 12.9716,
  baseLng: 77.5946,
  pickupLat: 12.9784,
  pickupLng: 77.6408,
  dropLat: 12.9611,
  dropLng: 77.6012,
  pickupLabel: 'Learner Pickup Point',
  dropLabel: 'Drop Point',
  simRunning: false,
  useLiveGps: false,
  progress: 0,
  liveLat: 12.9716,
  liveLng: 77.5946,
  startedBy: '',
  updatedAt: new Date().toISOString(),
};
import {
  AccountStatus,
  AnalyticsDatePreset,
  AnalyticsExportFormat,
  BookingType,
  BranchRestrictionMode,
  createMultiSchoolTestFixtures,
  DisbursementSourceModule,
  DisbursementStatus,
  DisbursementType,
  EmploymentType,
  ExistingLicenceStatus,
  FakeNotificationDeliveryAdapter,
  FakePractisedVehicleHistoryAdapter,
  FakeTrialBookingAdapter,
  FeedbackVisibility,
  GuardianLinkFlag,
  InvoiceSourceType,
  LicenceApplicationType,
  MembershipKind,
  NotificationCategory,
  NotificationChannel,
  NotificationPriority,
  OfficialTestResult,
  OfficialTestType,
  PayeeType,
  PaymentMethod,
  PayrollBatchType,
  PayoutRateType,
  Phase14AssessmentOutcome,
  PostPassTrigger,
  ProductType,
  QualificationVerificationStatus,
  RevenueCategory,
  SchoolRole,
  SessionOutcomeCode,
  SkillProficiencyLevel,
  SystemRoleKey,
  TaxRegime,
  TransmissionType,
} from '@driveflow/contracts';
import {
  AuthorizationService,
  CourseCatalogService,
  createInMemoryPhase2Store,
  createInMemoryPlatformStore,
  DrivingProgressService,
  EnquiryService,
  EntitlementLedgerService,
  EventSchemaRegistry,
  ExponentialRateLimiter,
  FleetService,
  IdempotencyService,
  InMemoryAuditLogService,
  InstructorService,
  LicenceApplicationService,
  LicenceRulesService,
  PayoutAgreementService,
  Phase14TestService,
  Phase15FinanceService,
  Phase16PayrollService,
  Phase17NotificationService,
  Phase18AnalyticsService,
  PrivateFileStorageService,
  RolesService,
  SchedulerService,
  SchedulingService,
  SchoolSettingsService,
  SeparationOfDutiesService,
  SessionExecutionService,
  SessionOutcomeMatrixService,
  SessionService,
  StudentProfileService,
  TransactionalOutboxService,
} from '@driveflow/api';
import { renderDriveFlowHtml } from '@driveflow/web';

async function bootstrapDemo() {
  const platformStore = createInMemoryPlatformStore();
  const phase2Store = createInMemoryPhase2Store();
  const audit = new InMemoryAuditLogService();
  const idempotency = new IdempotencyService();
  const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
  const sessions = new SessionService('dev-secret', audit);
  const roles = new RolesService(phase2Store, sessions, audit);
  const fixtures = createMultiSchoolTestFixtures();

  const schoolId = fixtures.schools.schoolA.id;
  const branchId = fixtures.branches.schoolABranch1.id;
  platformStore.schools.set(schoolId, fixtures.schools.schoolA);
  platformStore.branches.set(branchId, fixtures.branches.schoolABranch1);

  const presetsA = roles.seedSchoolPresets(schoolId);
  const baseCtx = fixtures.contexts.schoolAAdmin;

  // Seed memberships for all 4 roles
  const roleUsers = {
    ADMIN: { userId: baseCtx.actor.userId, kind: MembershipKind.STAFF, role: SchoolRole.SCHOOL_ADMIN, preset: SystemRoleKey.ADMIN, name: 'Priya Sharma (Owner)' },
    APPROVER: { userId: 'usr-approver-demo', kind: MembershipKind.STAFF, role: SchoolRole.SCHOOL_ADMIN, preset: SystemRoleKey.ADMIN, name: 'Vikram Mehta (Co-Owner)' },
    INSTRUCTOR: { userId: 'usr-inst-demo', kind: MembershipKind.STAFF, role: SchoolRole.INSTRUCTOR, preset: SystemRoleKey.INSTRUCTOR, name: 'Asha Rao (Instructor)' },
    STUDENT: { userId: 'usr-stu-demo', kind: MembershipKind.STUDENT, role: SchoolRole.STUDENT, preset: SystemRoleKey.STUDENT, name: 'Rohan Verma (Student)' },
    PARENT: { userId: 'usr-parent-demo', kind: MembershipKind.GUARDIAN, role: SchoolRole.GUARDIAN, preset: SystemRoleKey.PARENT, name: 'Meera Verma (Parent)' },
  };

  for (const [k, u] of Object.entries(roleUsers)) {
    phase2Store.memberships.set(`mem-${k}`, {
      id: `mem-${k}`,
      userId: u.userId,
      schoolId,
      kind: u.kind,
      role: u.role,
      status: AccountStatus.ACTIVE,
      allBranches: true,
      assignedBranchIds: [],
    });
    phase2Store.userRoles.push({
      membershipId: `mem-${k}`,
      schoolId,
      roleId: presetsA.get(u.preset).id,
      branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
    });
  }

  let instSvc;
  let studentSvc;
  const authz = new AuthorizationService(
    phase2Store,
    { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) },
    { getLinkedStudents: (p) => studentSvc.getLinkedStudents(p) },
    audit,
  );
  const sod = new SeparationOfDutiesService(phase2Store, authz, audit);
  const files = new PrivateFileStorageService(audit);
  const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
  const rules = new LicenceRulesService(authz, audit, outbox);
  const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
  const catalog = new CourseCatalogService(platformStore, authz, settings, idempotency, audit, outbox);
  const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-web');
  const enquiries = new EnquiryService(
    platformStore,
    authz,
    settings,
    new FakeTrialBookingAdapter(),
    scheduler,
    new ExponentialRateLimiter(),
    audit,
    outbox,
  );
  studentSvc = new StudentProfileService(authz, files, audit, outbox);
  instSvc = new InstructorService(platformStore, authz, audit, outbox);
  const agreements = new PayoutAgreementService(authz, sod, audit, outbox);
  const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
  const practised = new FakePractisedVehicleHistoryAdapter();

  let execSvc;
  const fleet = new FleetService(
    platformStore,
    authz,
    settings,
    { findExecutionByVehicleAndTime: (p) => execSvc.findExecutionByVehicleAndTime(p) },
    idempotency,
    audit,
    outbox,
  );
  const scheduling = new SchedulingService(
    platformStore,
    authz,
    settings,
    instSvc,
    fleet,
    ledger,
    practised,
    scheduler,
    idempotency,
    audit,
    outbox,
  );
  execSvc = new SessionExecutionService(
    authz,
    settings,
    matrix,
    fleet,
    scheduling,
    ledger,
    idempotency,
    audit,
    outbox,
  );
  const licenceApps = new LicenceApplicationService(authz, settings, rules, audit, outbox);
  const finance = new Phase15FinanceService(
    authz,
    { getLinkedStudents: (p) => studentSvc.getLinkedStudents(p) },
    idempotency,
    audit,
    outbox,
  );
  const phase14 = new Phase14TestService(
    authz,
    settings,
    rules,
    catalog,
    scheduling,
    practised,
    licenceApps,
    finance,
    idempotency,
    audit,
    outbox,
  );
  const progress = new DrivingProgressService(
    authz,
    { getLinkedStudents: (p) => studentSvc.getLinkedStudents(p) },
    phase14,
    idempotency,
    audit,
    outbox,
  );
  const payroll = new Phase16PayrollService(
    authz,
    matrix,
    agreements,
    fleet,
    execSvc,
    finance,
    idempotency,
    audit,
    outbox,
  );
  const notifs = new Phase17NotificationService(
    authz,
    settings,
    { getLinkedStudents: (p) => studentSvc.getLinkedStudents(p) },
    audit,
    outbox,
  );
  const analytics = new Phase18AnalyticsService(
    authz,
    settings,
    fleet,
    execSvc,
    licenceApps,
    phase14,
    finance,
    audit,
    outbox,
  );

  const adminCtx = baseCtx;
  const instCtx = { ...baseCtx, actor: { ...baseCtx.actor, userId: roleUsers.INSTRUCTOR.userId, role: SchoolRole.INSTRUCTOR } };
  const stuCtx = { ...baseCtx, actor: { ...baseCtx.actor, userId: roleUsers.STUDENT.userId, role: SchoolRole.STUDENT } };
  const parentCtx = { ...baseCtx, actor: { ...baseCtx.actor, userId: roleUsers.PARENT.userId, role: SchoolRole.GUARDIAN } };
  const ctxByRole = { ADMIN: adminCtx, INSTRUCTOR: instCtx, STUDENT: stuCtx, PARENT: parentCtx };

  await settings.updateSchoolSettings(adminCtx, {
    postPassTrigger: PostPassTrigger.ON_OFFICIAL_DL_PASS,
    reviewRequestUrl: 'https://g.page/r/apex-driving-review',
    offerNextCourseOnPass: true,
  });

  await finance.configureTaxProfile(adminCtx, {
    taxRegime: TaxRegime.GST_IN,
    legalName: 'DriveLog Academy Pvt Ltd',
    gstin: '29ABCDE1234F1Z5',
    pan: 'ABCDE1234F',
    stateCode: 'KA',
  });

  const rule = await rules.publishRuleVersion(adminCtx, {
    jurisdictionCode: 'IN-KA',
    jurisdictionName: 'Karnataka RTO',
    licenceCategoryCode: 'FOUR_WHEELER_CAR',
    minAgeYears: 18,
    llValidityDays: 180,
    dlWaitAfterLlDays: 30,
    dlTestWaitAfterFailDays: 7,
    maxRetestAttempts: 3,
    expiryReminderLeadDays: [30, 15, 7, 1, 0],
    waitPeriodEndNotifyDays: [3, 0],
    requiredDocuments: { LL: ['ID_PROOF'], DL: ['LL_COPY'] },
    effectiveFrom: '2026-01-01',
  });

  // Courses
  const carCourse = await catalog.createProduct(adminCtx, {
    code: 'CAR-20',
    name: '20-Lesson Car Beginner Course',
    description: 'Comprehensive manual car training with dual-control vehicles & RTO support.',
    productType: ProductType.COURSE_PACKAGE,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    transmissionType: TransmissionType.MANUAL,
    requiresDualControl: true,
    requiresLicenceTrack: true,
    entitlementTemplate: {
      practicalLessonCount: 20,
      practicalLessonDurationMinutes: 45,
      simulatorSessionCount: 2,
      simulatorDurationMinutes: 30,
      theoryClassCount: 4,
      includesTheoryAccess: true,
      validityDays: 180,
    },
    branchIds: [branchId],
  });

  // Students & Guardian
  const stu1 = await studentSvc.createStudent(adminCtx, {
    preferredBranchId: branchId,
    fullName: 'Rohan Verma',
    phone: '+919876543210',
    email: 'rohan@example.com',
    existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
    existingLicenceNumber: 'KA01-LL-2026',
    existingLicenceExpiryDate: '2027-04-01',
    userId: roleUsers.STUDENT.userId,
  });
  const stu2 = await studentSvc.createStudent(adminCtx, {
    preferredBranchId: branchId,
    fullName: 'Ananya Iyer',
    phone: '+919876543211',
    email: 'ananya@example.com',
    existingLicenceStatus: ExistingLicenceStatus.NONE,
  });

  await studentSvc.linkGuardian(adminCtx, {
    studentId: stu1.id,
    fullName: 'Meera Verma',
    phone: '+919876543299',
    relationship: 'Mother',
    userId: roleUsers.PARENT.userId,
    flags: [
      GuardianLinkFlag.VIEW_TRAINING,
      GuardianLinkFlag.VIEW_FINANCIALS,
      GuardianLinkFlag.RECEIVE_NOTIFICATIONS,
      GuardianLinkFlag.MANAGE_BOOKINGS,
    ],
  });

  // Enquiries
  const enqList = [];
  enqList.push(
    await enquiries.createEnquiry(adminCtx, {
      preferredBranchId: branchId,
      source: 'WALK_IN',
      fullName: 'Karthik Nair',
      phone: '+919811122233',
      interestedProductId: carCourse.id,
      licenceCategoryCode: 'FOUR_WHEELER_CAR',
      preferredTransmission: TransmissionType.MANUAL,
      existingLicenceStatus: ExistingLicenceStatus.NONE,
    }),
  );

  // Instructor + Qualification + Payout Agreement
  const inst = await instSvc.createInstructor(adminCtx, {
    userId: roleUsers.INSTRUCTOR.userId,
    employeeId: 'EMP-01',
    fullName: 'Asha Rao',
    branchIds: [branchId],
    joiningDate: '2026-01-01',
    employmentType: EmploymentType.FULL_TIME,
    vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
    transmissionsTaught: [TransmissionType.MANUAL],
  });
  const q = await instSvc.addQualification(adminCtx, {
    instructorId: inst.id,
    name: 'Driving Instructor Licence',
    certificateNumber: 'DIL-01',
    issuingAuthority: 'RTO',
    issueDate: '2025-01-01',
    expiryDate: '2028-01-01',
    isMandatory: true,
  });
  await instSvc.verifyQualification(adminCtx, inst.id, q.id, QualificationVerificationStatus.VERIFIED);
  const agVer = await agreements.publishAgreementVersion(adminCtx, {
    instructorId: inst.id,
    effectiveFrom: '2026-01-01',
    rateRules: [
      { rateType: PayoutRateType.PER_PRACTICAL_LESSON, amount: '400.00', currency: 'INR', overtimeMultiplier: null, weekendMultiplier: null },
    ],
  });
  const approverCtx = { ...baseCtx, actor: { ...baseCtx.actor, userId: roleUsers.APPROVER.userId } };
  await agreements.approveAgreementVersion(approverCtx, agVer.agreementId, agVer.versionNumber, roleUsers.INSTRUCTOR.userId);

  // Vehicles
  const veh1 = await fleet.createVehicle(adminCtx, {
    branchId,
    registrationNumber: 'KA01AB1234',
    make: 'Maruti',
    model: 'Swift',
    year: 2024,
    fuelType: 'PETROL',
    seatingCapacity: 5,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    transmissionType: TransmissionType.MANUAL,
    hasDualControl: true,
  });
  const veh2 = await fleet.createVehicle(adminCtx, {
    branchId,
    registrationNumber: 'KA01CD5678',
    make: 'Hyundai',
    model: 'i20',
    year: 2025,
    fuelType: 'PETROL',
    seatingCapacity: 5,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    transmissionType: TransmissionType.MANUAL,
    hasDualControl: true,
  });

  // Grants & Bookings
  const grant1 = await ledger.allocateFromSnapshot(adminCtx, {
    studentId: stu1.id,
    enrollmentId: 'enr-demo-1',
    totalCredits: 20,
    validityDays: 180,
  });
  const grant2 = await ledger.allocateFromSnapshot(adminCtx, {
    studentId: stu2.id,
    enrollmentId: 'enr-demo-2',
    totalCredits: 20,
    validityDays: 180,
  });

  const bookingsList = [];
  const bkgCompleted = await scheduling.createBooking(adminCtx, {
    branchId,
    bookingType: BookingType.PRACTICAL_LESSON,
    studentId: stu1.id,
    enrollmentId: 'enr-demo-1',
    grantId: grant1.id,
    instructorId: inst.id,
    vehicleId: veh1.id,
    startAtUtc: '2026-12-19T07:00:00.000Z',
    endAtUtc: '2026-12-19T08:00:00.000Z',
    idempotencyKey: 'demo-bkg-done',
  });
  const exec = await execSvc.startSession(adminCtx, {
    bookingId: bkgCompleted.id,
    startingOdometerKm: 1200,
    preUseChecklistPassed: true,
    idempotencyKey: 'demo-start-1',
  });
  await execSvc.finalizeSession(adminCtx, {
    executionId: exec.id,
    outcome: SessionOutcomeCode.COMPLETED,
    endingOdometerKm: 1225,
    postUseChecklistPassed: true,
    idempotencyKey: 'demo-end-1',
  });
  bookingsList.push({ ...bkgCompleted, status: 'COMPLETED' });

  const bkgUpcoming1 = await scheduling.createBooking(adminCtx, {
    branchId,
    bookingType: BookingType.PRACTICAL_LESSON,
    studentId: stu1.id,
    enrollmentId: 'enr-demo-1',
    grantId: grant1.id,
    instructorId: inst.id,
    vehicleId: veh2.id,
    startAtUtc: '2026-12-20T09:00:00.000Z',
    endAtUtc: '2026-12-20T10:00:00.000Z',
    idempotencyKey: 'demo-bkg-up1',
  });
  bookingsList.push(bkgUpcoming1);

  const bkgUpcoming2 = await scheduling.createBooking(adminCtx, {
    branchId,
    bookingType: BookingType.PRACTICAL_LESSON,
    studentId: stu2.id,
    enrollmentId: 'enr-demo-2',
    grantId: grant2.id,
    instructorId: inst.id,
    vehicleId: veh2.id,
    startAtUtc: '2026-12-21T10:30:00.000Z',
    endAtUtc: '2026-12-21T11:30:00.000Z',
    idempotencyKey: 'demo-bkg-up2',
  });
  bookingsList.push(bkgUpcoming2);

  // Driving Progress & Internal Assessment
  const skill1 = await progress.publishSkillVersion(adminCtx, {
    categoryName: 'Vehicle Control',
    skillName: 'Clutch & Gear Shifting',
    vehicleCategory: 'FOUR_WHEELER_CAR',
    minimumRequiredProficiency: SkillProficiencyLevel.COMPETENT,
  });
  const prg1 = await progress.initializeProgressForEnrollment(adminCtx, {
    branchId,
    studentId: stu1.id,
    enrollmentId: 'enr-demo-1',
    totalPlannedLessons: 20,
  });
  await progress.recordSkillAssessment(adminCtx, {
    progressId: prg1.id,
    skillId: skill1.skillId,
    instructorId: inst.id,
    phase10ExecutionId: exec.id,
    proficiencyLevel: SkillProficiencyLevel.COMPETENT,
    observationNotes: 'Smooth gear transitions in traffic.',
    idempotencyKey: 'demo-prg-1',
  });
  await progress.addFeedback(adminCtx, {
    progressId: prg1.id,
    instructorId: inst.id,
    visibility: FeedbackVisibility.GUARDIAN,
    message: 'Rohan is progressing steadily on clutch control.',
  });
  await phase14.recordInternalAssessment(adminCtx, {
    branchId,
    studentId: stu1.id,
    enrollmentId: 'enr-demo-1',
    sourceProductId: carCourse.id,
    instructorId: inst.id,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    transmissionType: TransmissionType.MANUAL,
    outcome: Phase14AssessmentOutcome.PASS,
    readinessNotes: 'Ready for official DL test.',
    idempotencyKey: 'demo-ida-1',
  });

  // Licence & Official Tests
  const llApp1 = await licenceApps.createApplication(adminCtx, {
    branchId,
    studentId: stu2.id,
    requiresLicenceTrack: true,
    applicationType: LicenceApplicationType.LEARNER_LICENCE,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    ruleTemplateId: rule.templateId,
    ruleVersionNumber: 1,
  });
  const llTest1 = await phase14.scheduleOfficialTest(adminCtx, {
    branchId,
    studentId: stu2.id,
    licenceApplicationId: llApp1.id,
    testType: OfficialTestType.LL_ONLINE_THEORY,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    scheduledAtUtc: '2026-12-10T10:00:00.000Z',
    idempotencyKey: 'demo-ll-1',
  });
  await phase14.recordOfficialTestResult(adminCtx, {
    testId: llTest1.id,
    officialResult: OfficialTestResult.PASS,
  });

  const llRec = await licenceApps.onboardExistingLlValidity(adminCtx, {
    branchId,
    studentId: stu1.id,
    vehicleCategories: ['FOUR_WHEELER_CAR'],
    ruleTemplateId: rule.templateId,
    ruleVersionNumber: 1,
    issueDate: '2026-10-01',
    validUntil: '2027-04-01',
    llNumber: 'KA01-LL-2026',
    nowUtc: new Date('2026-12-19T10:00:00.000Z'),
  });
  const dlApp = await licenceApps.createApplication(adminCtx, {
    branchId,
    studentId: stu1.id,
    requiresLicenceTrack: true,
    applicationType: LicenceApplicationType.DRIVING_LICENCE,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    ruleTemplateId: rule.templateId,
    ruleVersionNumber: 1,
    prerequisiteLlRecordId: llRec.id,
  });
  const dlTest = await phase14.scheduleOfficialTest(adminCtx, {
    branchId,
    studentId: stu1.id,
    licenceApplicationId: dlApp.id,
    prerequisiteLlRecordId: llRec.id,
    testType: OfficialTestType.DL_PRACTICAL,
    vehicleCategory: 'FOUR_WHEELER_CAR',
    scheduledAtUtc: '2026-12-19T10:00:00.000Z',
    idempotencyKey: 'demo-dl-1',
  });
  await phase14.recordOfficialTestResult(adminCtx, {
    testId: dlTest.id,
    officialResult: OfficialTestResult.PASS,
  });

  // Finance Invoices, Payments & Disbursements
  const payee = await finance.createPayeeReference(adminCtx, {
    payeeType: PayeeType.SUPPLIER,
    externalEntityId: 'fuel-1',
    displayName: 'City Fuel Station',
    maskedAccountSummary: 'HDFC ****4321',
  });
  const disb = await finance.createDisbursement(adminCtx, {
    branchId,
    disbursementType: DisbursementType.VEHICLE_EXPENSE,
    payeeReferenceId: payee.id,
    sourceModule: DisbursementSourceModule.PHASE_8_VEHICLE_EXPENSE,
    vehicleId: veh1.id,
    amount: '1250.00',
    currency: 'INR',
    paymentMethod: PaymentMethod.UPI,
  });
  await finance.transitionDisbursementStatus(adminCtx, {
    disbursementId: disb.id,
    status: DisbursementStatus.SETTLED,
    bankReference: 'UTR-DEMO-01',
  });

  const inv1 = await finance.createAndIssueInvoice(adminCtx, {
    branchId,
    studentId: stu1.id,
    sourceType: InvoiceSourceType.ENROLLMENT,
    sourceId: 'enr-demo-1',
    currency: 'INR',
    lines: [
      {
        description: '20-Lesson Car Course',
        revenueCategory: RevenueCategory.COURSE_FEE,
        isGovernmentFee: false,
        dueBeforeTest: true,
        unitPrice: '10000.00',
        taxRatePercent: 18,
      },
      {
        description: '2 Extra Reverse-Parking Lessons',
        revenueCategory: RevenueCategory.EXTRA_LESSON,
        isGovernmentFee: false,
        dueBeforeTest: false,
        unitPrice: '900.00',
        taxRatePercent: 18,
      },
      {
        description: 'RTO LL + DL Statutory Fee',
        revenueCategory: RevenueCategory.GOVT_FEE,
        isGovernmentFee: true,
        dueBeforeTest: true,
        unitPrice: '1500.00',
      },
    ],
    idempotencyKey: 'demo-inv-1',
  });
  const pay1 = await finance.recordPayment(adminCtx, {
    branchId,
    studentId: stu1.id,
    invoiceId: inv1.id,
    amount: '14362.00',
    method: PaymentMethod.UPI,
    idempotencyKey: 'demo-pay-1',
  });

  // Payroll Batch
  const pBatch = await payroll.createBatch(adminCtx, {
    branchId,
    batchType: PayrollBatchType.INSTRUCTOR_PAYOUT,
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    payDate: '2027-01-01',
  });
  const pCalc = await payroll.calculateInstructorBatch(adminCtx, pBatch.id);

  // Notifications for each role
  for (const [roleKey, u] of Object.entries(roleUsers)) {
    await notifs.dispatchNotification({
      schoolId,
      branchId,
      recipientUserId: u.userId,
      recipientRole: roleKey === 'PARENT' ? 'GUARDIAN' : roleKey,
      relatedStudentId: roleKey === 'PARENT' ? stu1.id : null,
      eventKey: 'DL_WAIT_PERIOD_COMPLETE',
      category: NotificationCategory.LICENCE_AND_TESTS,
      priority: NotificationPriority.NORMAL,
      title: 'DL Eligibility Update',
      body: 'Rohan Verma completed the 30-day LL wait period and passed the DL practical test.',
      deepLinkUrl: '/licence',
      channels: [NotificationChannel.IN_APP],
      idempotencyKey: `demo-ntf-1-${roleKey}`,
    });
  }
  await notifs.dispatchNotification({
    schoolId,
    branchId,
    recipientUserId: adminCtx.actor.userId,
    recipientRole: 'STAFF',
    eventKey: 'VEHICLE_BREAKDOWN',
    category: NotificationCategory.URGENT_SAFETY,
    priority: NotificationPriority.URGENT,
    title: 'URGENT: Tyre Puncture Reported (KA01AB1234)',
    body: 'Morning 07:00 booking flagged for vehicle inspection.',
    deepLinkUrl: '/fleet',
    channels: [NotificationChannel.IN_APP],
    idempotencyKey: 'demo-ntf-2-ADMIN',
  });

  return {
    schoolId,
    branchId,
    roleUsers,
    ctxByRole,
    analytics,
    finance,
    notifs,
    enquiries,
    enqList,
    students: [stu1, stu2],
    instructors: [inst],
    vehicles: [veh1, veh2],
    courses: [carCourse],
    bookingsList,
    grantsByStudent: { [stu1.id]: grant1.id, [stu2.id]: grant2.id },
    invoices: [pay1.invoice],
    receipts: [pay1.receipt],
    payrollBatch: pCalc,
    licenceApps,
    phase14,
    progress,
    scheduling,
    studentSvc,
  };
}

const STATE_FILE = path.resolve(process.cwd(), '.data', 'driveflow-state.json');
let persistedActions = [];

async function loadPersistedActions() {
  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?id=eq.default&select=state_json`, {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      });
      if (resp.ok) {
        const rows = await resp.json();
        const actions = rows?.[0]?.state_json?.actions;
        if (Array.isArray(actions)) return actions;
      } else {
        console.warn(`[state] Supabase state load failed (${resp.status})`);
      }
    } catch (err) {
      console.warn('[state] Supabase state load error:', err instanceof Error ? err.message : String(err));
    }
  }
  if (fs.existsSync(STATE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (Array.isArray(parsed.actions)) return parsed.actions;
    } catch {}
  }
  return [];
}

async function savePersistedActions(actions) {
  const dataDir = path.dirname(STATE_FILE);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify({ actions }, null, 2), 'utf8');

  const cfg = getSupabaseConfig();
  if (!cfg) return;
  try {
    const resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?on_conflict=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: 'default',
        state_json: { actions },
        updated_at: new Date().toISOString(),
      }),
    });
    if (!resp.ok) {
      console.warn(`[state] Supabase state save failed (${resp.status})`);
    }
  } catch (err) {
    console.warn('[state] Supabase state save error:', err instanceof Error ? err.message : String(err));
  }
}

async function persistAction(action) {
  persistedActions.push(action);
  await savePersistedActions(persistedActions);
}

async function replaySavedActions(appState) {
  persistedActions = await loadPersistedActions();
  const bookingIdMap = new Map();
  for (const act of persistedActions) {
    try {
      const ctx = appState.ctxByRole[act.roleKey] || appState.ctxByRole.ADMIN;
      if (act.type === 'CREATE_ENQUIRY') {
        const created = await appState.enquiries.createEnquiry(ctx, act.payload);
        appState.enqList.unshift(created);
      } else if (act.type === 'CREATE_BOOKING') {
        const created = await appState.scheduling.createBooking(ctx, act.payload);
        if (act.originalId) bookingIdMap.set(act.originalId, created.id);
        appState.bookingsList.unshift(created);
      } else if (act.type === 'CANCEL_BOOKING') {
        const targetId = bookingIdMap.get(act.bookingId) || act.bookingId;
        const result = await appState.scheduling.cancelBooking(ctx, {
          bookingId: targetId,
          isSelfCancel: Boolean(act.isSelfCancel),
        });
        const idx = appState.bookingsList.findIndex((b) => b.id === targetId);
        if (idx !== -1) appState.bookingsList[idx] = result.booking;
      } else if (act.type === 'MARK_NOTIFICATION_READ') {
        await appState.notifs.markAsRead(ctx, act.notificationId);
      } else if (act.type === 'MARK_ALL_NOTIFICATIONS_READ') {
        await appState.notifs.markAllAsRead(ctx);
      }
    } catch (err) {
      console.warn('[state] Replay action skipped:', act.type, err instanceof Error ? err.message : String(err));
    }
  }
}

const UI_STATE_FILE = path.resolve(process.cwd(), '.data', 'driveflow-ui-state.json');
const persistedUiStateBySchool = new Map();

function getUiStateFileForSchool(schoolId) {
  const sid = String(schoolId || DEFAULT_SCHOOL_ID).replace(/[^a-zA-Z0-9_-]/g, '');
  if (sid === DEFAULT_SCHOOL_ID) return UI_STATE_FILE;
  return path.resolve(process.cwd(), '.data', `driveflow-ui-state-${sid}.json`);
}

async function loadPersistedUiState(schoolId = DEFAULT_SCHOOL_ID) {
  const sid = schoolId || DEFAULT_SCHOOL_ID;
  if (persistedUiStateBySchool.has(sid)) return persistedUiStateBySchool.get(sid);
  const stateKey = sid === DEFAULT_SCHOOL_ID ? 'ui_state' : `ui_state:${sid}`;
  const cfg = getSupabaseConfig();
  if (cfg) {
    try {
      const resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?id=eq.${encodeURIComponent(stateKey)}&select=state_json`, {
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
        },
      });
      if (resp.ok) {
        const rows = await resp.json();
        const st = rows?.[0]?.state_json;
        if (st && typeof st === 'object' && !Array.isArray(st) && Object.keys(st).length > 0) {
          persistedUiStateBySchool.set(sid, st);
          return st;
        }
      } else {
        console.warn(`[ui-state] Supabase load failed (${resp.status})`);
      }
    } catch (err) {
      console.warn('[ui-state] Supabase load error:', err instanceof Error ? err.message : String(err));
    }
  }
  const filePath = getUiStateFileForSchool(sid);
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        persistedUiStateBySchool.set(sid, parsed);
        return parsed;
      }
    } catch {}
  }
  return null;
}

async function savePersistedUiState(nextState, schoolId = DEFAULT_SCHOOL_ID) {
  const sid = schoolId || DEFAULT_SCHOOL_ID;
  persistedUiStateBySchool.set(sid, nextState);
  const filePath = getUiStateFileForSchool(sid);
  const dataDir = path.dirname(filePath);
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(nextState, null, 2), 'utf8');

  const cfg = getSupabaseConfig();
  if (!cfg) return;
  const stateKey = sid === DEFAULT_SCHOOL_ID ? 'ui_state' : `ui_state:${sid}`;
  const nowIso = new Date().toISOString();
  try {
    let resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?on_conflict=id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: stateKey,
        school_id: sid,
        state_json: nextState,
        updated_at: nowIso,
      }),
    });
    if (!resp.ok && resp.status === 400) {
      resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?on_conflict=id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: stateKey,
          state_json: nextState,
          updated_at: nowIso,
        }),
      });
    }
    if (!resp.ok) {
      const errTxt = await resp.text().catch(() => '');
      console.warn(`[ui-state] Supabase save failed (${resp.status}): ${errTxt}`);
    }
  } catch (err) {
    console.warn('[ui-state] Supabase save error:', err instanceof Error ? err.message : String(err));
  }
}

await authStore.loadFromSupabase();
const state = await bootstrapDemo();
await replaySavedActions(state);
await loadPersistedUiState(DEFAULT_SCHOOL_ID);
const html = renderDriveFlowHtml();
const port = Number(process.env.PORT || 3000);

async function readJsonBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://localhost:${port}`);
    const sessionUser = verifySessionCookie(req, authStore);

    if (req.method === 'GET' && url.pathname === '/api/system/persistence-status') {
      if (!sessionUser || sessionUser.role !== 'admin') {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden' }));
        return;
      }
      const cfg = getSupabaseConfig();
      let supabaseReachable = false;
      let stateTableOk = false;
      let schoolsTableOk = false;
      if (cfg) {
        try {
          const r1 = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?select=id&limit=1`, {
            headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
          });
          supabaseReachable = true;
          stateTableOk = r1.ok;
          const r2 = await fetch(`${cfg.url}/rest/v1/schools?select=id&limit=1`, {
            headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
          });
          schoolsTableOk = r2.ok;
        } catch {}
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        supabaseConfigured: Boolean(cfg),
        supabaseReachable,
        stateTableOk,
        schoolsTableOk,
        schoolsCount: authStore.schools.length,
        usersCount: authStore.users.length,
      }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/auth/session') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ authenticated: Boolean(sessionUser), user: sessionUser }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/schools') {
      const stateFilter = url.searchParams.get('state') || '';
      const areaFilter = url.searchParams.get('area') || '';
      const result = authStore.listSchools({ state: stateFilter, area: areaFilter });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/schools/register') {
      const body = await readJsonBody(req);
      const { school, user } = authStore.registerSchool(body);
      await authStore.syncAuthBackupToSupabase();
      const cookie = signSessionCookie(user);
      res.writeHead(201, {
        'Content-Type': 'application/json',
        'Set-Cookie': `df_session=${cookie}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`,
      });
      res.end(JSON.stringify({ school, user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const result = authStore.authenticate(body.username, body.password, body.portal, body.schoolName);
      if (!result.ok) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: result.error }));
        return;
      }
      const cookie = signSessionCookie(result.user);
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Set-Cookie': `df_session=${cookie}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`,
      });
      res.end(JSON.stringify({ user: result.user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/signup') {
      const body = await readJsonBody(req);
      const user = authStore.signupLearner({
        username: body.username,
        password: body.password,
        full_name: body.full_name,
        phone: body.phone,
        email: body.email,
        school_id: body.school_id,
      });
      await authStore.syncAuthBackupToSupabase();
      const cookie = signSessionCookie(user);
      res.writeHead(201, {
        'Content-Type': 'application/json',
        'Set-Cookie': `df_session=${cookie}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`,
      });
      res.end(JSON.stringify({ user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/logout') {
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Set-Cookie': 'df_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0',
      });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/switch-school') {
      if (!sessionUser || !sessionUser.is_super_admin) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Main Admin access required' }));
        return;
      }
      const body = await readJsonBody(req);
      let nextUser;
      if (body.school_id === 'ALL_SCHOOLS') {
        nextUser = { ...sessionUser, school_id: 'ALL_SCHOOLS', school_name: 'All Driving Schools' };
      } else {
        const targetSchool = authStore.getSchoolById(body.school_id);
        if (!targetSchool) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Driving school not found' }));
          return;
        }
        nextUser = { ...sessionUser, school_id: targetSchool.id, school_name: targetSchool.school_name };
      }
      const cookie = signSessionCookie(nextUser);
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Set-Cookie': `df_session=${cookie}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`,
      });
      res.end(JSON.stringify({ user: nextUser }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/auth/users') {
      if (!sessionUser || !['admin', 'office'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin or Office access required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const visibleUsers = sessionUser.is_super_admin && sid === 'ALL_SCHOOLS'
        ? authStore.users
        : authStore.users.filter((u) => (u.school_id || DEFAULT_SCHOOL_ID) === sid);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        users: visibleUsers.map((u) => authStore.sanitize(u)),
      }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/provision') {
      if (!sessionUser || !['admin', 'office'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin or Office access required' }));
        return;
      }
      const body = await readJsonBody(req);
      const user = authStore.provisionUser({
        ...body,
        school_id: sessionUser.school_id || DEFAULT_SCHOOL_ID,
      });
      await authStore.syncAuthBackupToSupabase();
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/reset-password') {
      if (!sessionUser || !['admin', 'office'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin or Office access required' }));
        return;
      }
      const body = await readJsonBody(req);
      const user = authStore.resetPassword({
        ...body,
        school_id: sessionUser.is_super_admin && body.school_id ? body.school_id : (sessionUser.school_id || DEFAULT_SCHOOL_ID),
        is_super_admin: Boolean(sessionUser.is_super_admin),
      });
      await authStore.syncAuthBackupToSupabase();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/delete-account') {
      if (!sessionUser || !['admin', 'office'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin or Office access required' }));
        return;
      }
      const body = await readJsonBody(req);
      const result = await authStore.deleteAccount({
        linked_entity_id: body.linked_entity_id,
        username: body.username,
        school_id: sessionUser.is_super_admin && body.school_id ? body.school_id : (sessionUser.school_id || DEFAULT_SCHOOL_ID),
        is_super_admin: Boolean(sessionUser.is_super_admin),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/delete-all-learners') {
      if (!sessionUser || !['admin', 'office'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin or Office access required' }));
        return;
      }
      const result = await authStore.deleteAllLearners({
        school_id: sessionUser.school_id || DEFAULT_SCHOOL_ID,
        is_super_admin: Boolean(sessionUser.is_super_admin),
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/auth/change-credentials') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      const user = authStore.changeOwnCredentials({
        userId: sessionUser.id,
        currentPassword: body.currentPassword,
        newUsername: body.newUsername,
        newPassword: body.newPassword,
      });
      await authStore.syncAuthBackupToSupabase();
      const cookie = signSessionCookie(user);
      res.writeHead(200, {
        'Content-Type': 'application/json',
        'Set-Cookie': `df_session=${cookie}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`,
      });
      res.end(JSON.stringify({ user }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/admin/guard-check') {
      if (!sessionUser || sessionUser.role !== 'admin') {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Admin / Owner only' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/ai-coach') {
      if (!sessionUser || !['learner', 'admin'].includes(sessionUser.role)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Learner portal access required' }));
        return;
      }
      const body = await readJsonBody(req);
      const result = await callAiDrivingCoach({
        message: body.message,
        history: body.history,
        learnerContext: body.learnerContext,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/mock-test/generate') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      const result = await generateAiMockTestQuestions({ count: Number(body.count || 5) });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/sos') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        id: 'sos-' + Date.now(),
        triggeredBy: sessionUser.full_name,
        role: sessionUser.role,
        type: body.type || 'OTHER',
        note: body.note || '',
        lat: body.lat ?? null,
        lng: body.lng ?? null,
        createdAt: new Date().toISOString(),
      }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/gps-tracking') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(gpsTrackingState));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/gps-tracking') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      const allowedFields = [
        'baseLat', 'baseLng', 'pickupLat', 'pickupLng', 'dropLat', 'dropLng',
        'pickupLabel', 'dropLabel', 'simRunning', 'useLiveGps', 'progress',
        'liveLat', 'liveLng', 'startedBy',
      ];
      for (const k of allowedFields) {
        if (body[k] !== undefined) gpsTrackingState[k] = body[k];
      }
      gpsTrackingState.updatedAt = new Date().toISOString();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(gpsTrackingState));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/tracking/geocode') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const q = url.searchParams.get('q') || '';
      const results = await geocodeAddress(q);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/tracking/reverse') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const lat = Number(url.searchParams.get('lat'));
      const lng = Number(url.searchParams.get('lng'));
      const location = await reverseGeocode(lat, lng);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ location }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/route') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      const routeResult = await calculateDrivingRoute({
        originLat: Number(body.originLat),
        originLng: Number(body.originLng),
        destLat: Number(body.destLat),
        destLng: Number(body.destLng),
        preference: body.preference || 'FASTEST',
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(routeResult));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/tracking/session') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      await trackingStore.loadFromSupabase(sid);
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canView(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Not authorized to view this tracking session' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(trackingStore.computeLiveView(sess)));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/locations') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canView(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Not authorized for this tracking session' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = trackingStore.updateLocations(sess, sessionUser, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/start') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canControlTrip(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Only authorized staff or assigned instructor can start tracking' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = trackingStore.startTrip(sess, sessionUser, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/location') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canControlTrip(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Only assigned instructor or staff can submit vehicle GPS' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = await trackingStore.recordGpsUpdate(sess, sessionUser, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/confirm-pickup') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canControlTrip(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Only authorized staff or instructor can confirm pickup' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = trackingStore.confirmPickup(sess, sessionUser, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/confirm-dropoff') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canControlTrip(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Only authorized staff or instructor can confirm drop-off' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = trackingStore.confirmDropoff(sess, sessionUser, body);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/tracking/session/stop') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      const sess = trackingStore.getOrCreateSession(sid);
      if (!trackingStore.canControlTrip(sess, sessionUser)) {
        res.writeHead(403, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden: Only authorized staff or instructor can stop tracking' }));
        return;
      }
      const body = await readJsonBody(req);
      const updated = trackingStore.stopTrip(sess, sessionUser, body.reason || 'CANCELLED');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/app-state') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      if (sessionUser.is_super_admin && sid === 'ALL_SCHOOLS') {
        const arrKeys = [
          'enquiries', 'learners', 'instructors', 'courses', 'vehicles', 'bookings',
          'officialTests', 'mockAttempts', 'invoices', 'disbursements', 'payrollBatches',
          'notifications', 'leaves', 'sosAlerts', 'coursePriceLogs',
        ];
        const merged = {};
        for (const k of arrKeys) merged[k] = [];
        for (const sch of authStore.schools) {
          const st = await loadPersistedUiState(sch.id);
          if (!st) continue;
          for (const k of arrKeys) {
            if (Array.isArray(st[k])) {
              for (const item of st[k]) {
                merged[k].push(item && typeof item === 'object' ? { ...item, _schoolId: sch.id, _schoolName: sch.school_name } : item);
              }
            }
          }
          if (!merged.upiSettings && st.upiSettings) merged.upiSettings = st.upiSettings;
          if (!merged.gpsTracking && st.gpsTracking) merged.gpsTracking = st.gpsTracking;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ state: merged }));
        return;
      }
      const st = await loadPersistedUiState(sid);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ state: st }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/app-state') {
      if (!sessionUser) {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Authentication required' }));
        return;
      }
      const body = await readJsonBody(req);
      if (!body || typeof body.state !== 'object' || Array.isArray(body.state)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid state payload' }));
        return;
      }
      const sid = sessionUser.school_id || DEFAULT_SCHOOL_ID;
      if (sid === 'ALL_SCHOOLS') {
        const arrKeys = [
          'enquiries', 'learners', 'instructors', 'courses', 'vehicles', 'bookings',
          'officialTests', 'mockAttempts', 'invoices', 'disbursements', 'payrollBatches',
          'notifications', 'leaves', 'sosAlerts', 'coursePriceLogs',
        ];
        const perSchool = new Map();
        for (const sch of authStore.schools) {
          const existing = (await loadPersistedUiState(sch.id)) || {};
          const next = { ...existing };
          for (const k of arrKeys) next[k] = [];
          perSchool.set(sch.id, next);
        }
        if (!perSchool.has(DEFAULT_SCHOOL_ID)) {
          perSchool.set(DEFAULT_SCHOOL_ID, {});
        }
        for (const k of arrKeys) {
          const items = Array.isArray(body.state[k]) ? body.state[k] : [];
          for (const item of items) {
            const targetId = (item && typeof item === 'object' && item._schoolId && perSchool.has(item._schoolId))
              ? item._schoolId
              : DEFAULT_SCHOOL_ID;
            const bucket = perSchool.get(targetId);
            if (!Array.isArray(bucket[k])) bucket[k] = [];
            bucket[k].push(item);
          }
        }
        for (const [targetId, st] of perSchool.entries()) {
          if (body.state.upiSettings && targetId === DEFAULT_SCHOOL_ID) st.upiSettings = body.state.upiSettings;
          if (body.state.gpsTracking && targetId === DEFAULT_SCHOOL_ID) st.gpsTracking = body.state.gpsTracking;
          await savePersistedUiState(st, targetId);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      await savePersistedUiState(body.state, sid);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/bootstrap') {
      const rawRole = (url.searchParams.get('role') || 'ADMIN').toUpperCase();
      const roleKey = rawRole === 'LEARNER' ? 'STUDENT' : rawRole;
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const preset = url.searchParams.get('preset') || AnalyticsDatePreset.THIS_MONTH;

      const notifications = await state.notifs.getInbox(ctx);
      const unreadCount = await state.notifs.getUnreadCount(ctx);

      if (roleKey === 'ADMIN') {
        const overview = await state.analytics.getOverview(ctx, { branchId: state.branchId, preset });
        const llPipe = await state.licenceApps.getPipeline(ctx, LicenceApplicationType.LEARNER_LICENCE, state.branchId);
        const dlPipe = await state.licenceApps.getPipeline(ctx, LicenceApplicationType.DRIVING_LICENCE, state.branchId);
        const officialTests = await state.phase14.listOfficialTests(ctx);
        const disbursements = state.finance.listDisbursements(state.schoolId);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            role: roleKey,
            user: state.roleUsers[roleKey],
            overview,
            enquiries: state.enqList,
            students: state.students,
            instructors: state.instructors,
            vehicles: state.vehicles,
            courses: state.courses,
            bookings: state.bookingsList,
            llPipeline: llPipe.applications,
            dlPipeline: dlPipe.applications,
            officialTests,
            invoices: state.invoices,
            receipts: state.receipts,
            disbursements,
            payrollBatch: state.payrollBatch,
            notifications,
            unreadCount,
          }),
        );
        return;
      }

      if (roleKey === 'INSTRUCTOR') {
        const myBookings = state.bookingsList.filter((b) => b.instructorId === state.instructors[0].id);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            role: roleKey,
            user: state.roleUsers[roleKey],
            bookings: myBookings,
            students: state.students,
            vehicles: state.vehicles,
            payrollBatch: state.payrollBatch,
            notifications,
            unreadCount,
          }),
        );
        return;
      }

      if (roleKey === 'STUDENT') {
        const stuId = state.students[0].id;
        const myBookings = state.bookingsList.filter((b) => b.studentId === stuId);
        const myInvoices = state.invoices.filter((i) => i.studentId === stuId);
        const myReceipts = state.receipts;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            role: roleKey,
            user: state.roleUsers[roleKey],
            students: [state.students[0]],
            courses: state.courses,
            bookings: myBookings,
            invoices: myInvoices,
            receipts: myReceipts,
            notifications,
            unreadCount,
          }),
        );
        return;
      }

      // PARENT / GUARDIAN strictly scoped to linked students
      const links = await state.studentSvc.getLinkedStudents({
        schoolId: state.schoolId,
        guardianUserId: ctx.actor.userId,
      });
      const linkedIds = new Set(links.filter((l) => l.enabled).map((l) => l.studentId));
      const linkedStudents = state.students.filter((s) => linkedIds.has(s.id));
      const linkedBookings = state.bookingsList.filter((b) => linkedIds.has(b.studentId));
      const linkedInvoices = state.invoices.filter((i) => linkedIds.has(i.studentId));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          role: roleKey,
          user: state.roleUsers[roleKey],
          students: linkedStudents,
          bookings: linkedBookings,
          invoices: linkedInvoices,
          receipts: state.receipts,
          notifications,
          unreadCount,
        }),
      );
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/enquiries') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const payload = {
        preferredBranchId: state.branchId,
        source: body.source || 'WALK_IN',
        fullName: body.fullName,
        phone: body.phone,
        email: body.email || null,
        interestedProductId: state.courses[0].id,
        licenceCategoryCode: 'FOUR_WHEELER_CAR',
        preferredTransmission: body.preferredTransmission || TransmissionType.MANUAL,
        existingLicenceStatus: body.existingLicenceStatus || ExistingLicenceStatus.NONE,
      };
      const created = await state.enquiries.createEnquiry(ctx, payload);
      state.enqList.unshift(created);
      await persistAction({ type: 'CREATE_ENQUIRY', roleKey, payload });
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(created));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/bookings') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const studentId = body.studentId || state.students[0].id;
      const payload = {
        branchId: state.branchId,
        bookingType: body.bookingType || BookingType.PRACTICAL_LESSON,
        studentId,
        enrollmentId: 'enr-demo-1',
        grantId: state.grantsByStudent[studentId] || state.grantsByStudent[state.students[0].id],
        instructorId: body.instructorId || state.instructors[0].id,
        vehicleId: body.vehicleId || state.vehicles[1].id,
        startAtUtc: body.startAtUtc,
        endAtUtc: body.endAtUtc,
        isSelfBooking: roleKey === 'STUDENT' || roleKey === 'PARENT',
        idempotencyKey: `ui-bkg-${Date.now()}-${Math.random()}`,
      };
      const created = await state.scheduling.createBooking(ctx, payload);
      state.bookingsList.unshift(created);
      await persistAction({ type: 'CREATE_BOOKING', roleKey, originalId: created.id, payload });
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(created));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/bookings/cancel') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const isSelfCancel = roleKey === 'STUDENT' || roleKey === 'PARENT';
      const result = await state.scheduling.cancelBooking(ctx, {
        bookingId: body.bookingId,
        isSelfCancel,
      });
      const idx = state.bookingsList.findIndex((b) => b.id === body.bookingId);
      if (idx !== -1) state.bookingsList[idx] = result.booking;
      await persistAction({ type: 'CANCEL_BOOKING', roleKey, bookingId: body.bookingId, isSelfCancel });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.booking));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/notifications/read') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const updated = await state.notifs.markAsRead(ctx, body.notificationId);
      await persistAction({ type: 'MARK_NOTIFICATION_READ', roleKey, notificationId: body.notificationId });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(updated));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/notifications/mark-all-read') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const count = await state.notifs.markAllAsRead(ctx);
      await persistAction({ type: 'MARK_ALL_NOTIFICATIONS_READ', roleKey });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ markedRead: count }));
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/snapshots') {
      const body = await readJsonBody(req);
      const roleKey = (body.role || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const snap = await state.analytics.createSharedSnapshot(ctx, {
        branchId: state.branchId,
        title: 'DriveFlow Executive KPI Snapshot',
        preset: body.preset || AnalyticsDatePreset.THIS_MONTH,
        expiresInHours: 24,
      });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(snap));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/export') {
      const roleKey = (url.searchParams.get('role') || 'ADMIN').toUpperCase();
      const ctx = state.ctxByRole[roleKey] || state.ctxByRole.ADMIN;
      const overview = await state.analytics.getOverview(ctx, {
        branchId: state.branchId,
        preset: AnalyticsDatePreset.THIS_MONTH,
      });
      const exp = await state.analytics.exportReport(ctx, {
        reportKey: 'executive-income-breakdown',
        format: AnalyticsExportFormat.CSV,
        headers: ['Category', 'Currency', 'Amount'],
        rows: Object.entries(overview.incomeBreakdown.byCategory).map(([k, v]) => [k, overview.incomeBreakdown.currency, v]),
      });
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="driveflow-income-breakdown.csv"',
      });
      res.end(exp.content);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  } catch (err) {
    const status = err?.name === 'ForbiddenError' ? 403 : err?.name === 'TenantAuthorizationError' ? 404 : 400;
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }));
  }
});

server.listen(port, () => {
  console.log(`DriveLog SaaS Application running at http://localhost:${port}`);
});
