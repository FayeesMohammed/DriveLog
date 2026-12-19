import crypto from 'node:crypto';
import {
  AuditAction,
  BookingType,
  DueBeforeTestGateStatus,
  ExtraLessonRecommendationDto,
  ExtraLessonSourceType,
  ExtraLessonStatus,
  IAuditLogService,
  IIdempotencyService,
  IInternalAssessmentLookupPort,
  IOutboxService,
  IPaymentGateEligibilityPort,
  IPractisedVehicleHistoryPort,
  InternalDrivingAssessmentDto,
  LLValidityStatus,
  LicenceApplicationType,
  OfficialLicenceTestDto,
  OfficialTestGateCheckDto,
  OfficialTestResult,
  OfficialTestType,
  PaymentGateMode,
  Phase14AssessmentOutcome,
  Phase14InternalAssessmentSummaryDto,
  PostPassTrigger,
  PostPassWorkflowLogDto,
  PriorityClass,
  SchoolOperationContext,
  TransmissionType,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { LicenceRulesService } from '../phase3-settings/licence-rules.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { CourseCatalogService } from '../phase4-courses/course-catalog.service.js';
import { SchedulingService } from '../phase9-scheduling/scheduling.service.js';
import {
  LicenceApplicationService,
  addDaysToIsoDate,
  getTodayIsoInTimezone,
} from '../phase13-licence/licence-application.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class Phase14TestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'Phase14TestError';
  }
}

export class Phase14TestService implements IInternalAssessmentLookupPort {
  private readonly assessments = new Map<string, InternalDrivingAssessmentDto>();
  private readonly officialTests = new Map<string, OfficialLicenceTestDto>();
  private readonly extraLessons = new Map<string, ExtraLessonRecommendationDto>();
  private readonly postPassLogs = new Map<string, PostPassWorkflowLogDto>();
  private readonly postPassUniqueKeys = new Set<string>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly settingsService: SchoolSettingsService,
    private readonly licenceRulesService: LicenceRulesService,
    private readonly courseCatalog: CourseCatalogService,
    private readonly schedulingService: SchedulingService,
    private readonly practisedVehiclePort: IPractisedVehicleHistoryPort,
    private readonly licenceAppService: LicenceApplicationService,
    private readonly paymentGatePort: IPaymentGateEligibilityPort,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  async getLatestInternalAssessment(params: {
    schoolId: string;
    studentId: string;
    enrollmentId: string;
  }): Promise<Phase14InternalAssessmentSummaryDto | null> {
    const matches = [...this.assessments.values()]
      .filter(
        (a) =>
          a.schoolId === params.schoolId &&
          a.studentId === params.studentId &&
          a.enrollmentId === params.enrollmentId,
      )
      .sort((a, b) => b.assessedAtUtc.localeCompare(a.assessedAtUtc));
    if (matches.length === 0) return null;
    const latest = matches[0];
    return {
      assessmentId: latest.id,
      outcome: latest.outcome,
      assessedAtUtc: latest.assessedAtUtc,
      assessorId: latest.instructorId,
      summaryNotes: latest.readinessNotes,
    };
  }

  async recordInternalAssessment(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      studentId: string;
      enrollmentId?: string | null;
      sourceProductId?: string | null;
      instructorId: string;
      vehicleCategory: string;
      transmissionType: TransmissionType;
      vehicleId?: string | null;
      linkedSessionId?: string | null;
      assessedAtUtc?: string;
      skillRubricSnapshotJson?: Record<string, unknown>;
      outcome: Phase14AssessmentOutcome;
      readinessNotes?: string | null;
      recommendedExtraLessons?: number;
      recommendedFocusAreas?: readonly string[];
      idempotencyKey: string;
    },
  ): Promise<InternalDrivingAssessmentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase14.recordInternalAssessment',
      key: input.idempotencyKey,
      payload: input,
      handler: async () => {
        const now = new Date().toISOString();
        const assessment: InternalDrivingAssessmentDto = {
          id: `ida_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          studentId: input.studentId,
          enrollmentId: input.enrollmentId ?? null,
          instructorId: input.instructorId,
          vehicleCategory: input.vehicleCategory,
          transmissionType: input.transmissionType,
          vehicleId: input.vehicleId ?? null,
          linkedSessionId: input.linkedSessionId ?? null,
          assessedAtUtc: input.assessedAtUtc ?? now,
          skillRubricSnapshotJson: input.skillRubricSnapshotJson ?? {},
          outcome: input.outcome,
          readinessNotes: input.readinessNotes ?? null,
          recommendedExtraLessons: Math.max(0, input.recommendedExtraLessons ?? 0),
          recommendedFocusAreas: [...(input.recommendedFocusAreas ?? [])],
          createdAt: now,
          updatedAt: now,
        };
        this.assessments.set(assessment.id, assessment);

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'INTERNAL_ASSESSMENT_RECORDED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `ida-rec-${assessment.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'phase14-test-service',
          payload: {
            schoolId: ctx.schoolId,
            assessmentId: assessment.id,
            studentId: assessment.studentId,
            outcome: assessment.outcome,
          },
        });

        if (assessment.outcome === Phase14AssessmentOutcome.PASS) {
          await this.maybeEmitPostPass(ctx, {
            studentId: assessment.studentId,
            enrollmentId: assessment.enrollmentId,
            sourceProductId: input.sourceProductId ?? null,
            branchId: assessment.branchId,
            expectedTrigger: PostPassTrigger.ON_INTERNAL_ASSESSMENT_PASS,
            sourceRecordType: 'INTERNAL_ASSESSMENT',
            sourceRecordId: assessment.id,
          });
        }

        return assessment;
      },
    });
    return res.response;
  }

  async listInternalAssessments(
    ctx: SchoolOperationContext,
    filter?: { studentId?: string; branchId?: string },
  ): Promise<InternalDrivingAssessmentDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_INTERNAL_ASSESSMENTS');
    return [...this.assessments.values()].filter(
      (a) =>
        a.schoolId === ctx.schoolId &&
        (!filter?.studentId || a.studentId === filter.studentId) &&
        (!filter?.branchId || a.branchId === filter.branchId),
    );
  }

  async checkOfficialTestGate(
    ctx: SchoolOperationContext,
    params: {
      branchId: string;
      studentId: string;
      enrollmentId?: string | null;
      licenceApplicationId: string;
      prerequisiteLlRecordId?: string | null;
      testType: OfficialTestType;
      vehicleCategory: string;
      scheduledDateIso?: string;
    },
  ): Promise<OfficialTestGateCheckDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_DRIVING_TESTS');

    const blockers: string[] = [];
    const app = this.licenceAppService.getApplicationById(
      ctx.schoolId,
      params.licenceApplicationId,
    );
    if (!app) {
      blockers.push('LicenceApplication not found in school');
    } else if (
      params.testType === OfficialTestType.LL_ONLINE_THEORY &&
      app.applicationType !== LicenceApplicationType.LEARNER_LICENCE
    ) {
      blockers.push('LL_ONLINE_THEORY requires a LEARNER_LICENCE application');
    } else if (
      params.testType === OfficialTestType.DL_PRACTICAL &&
      app.applicationType !== LicenceApplicationType.DRIVING_LICENCE
    ) {
      blockers.push('DL_PRACTICAL requires a DRIVING_LICENCE application');
    }

    const tzResolved = await this.settingsService.resolveSetting(
      ctx.schoolId,
      'schoolTimezone',
      params.branchId,
    );
    const tz = String(tzResolved.value || 'Asia/Kolkata');
    const todayIso = params.scheduledDateIso ?? getTodayIsoInTimezone(tz);

    if (params.testType === OfficialTestType.DL_PRACTICAL) {
      const llId = params.prerequisiteLlRecordId ?? app?.prerequisiteLlRecordId ?? null;
      if (!llId) {
        blockers.push('DL_PRACTICAL requires an active LLValidityRecord');
      } else {
        const ll = this.licenceAppService.getLlValidityRecordById(ctx.schoolId, llId);
        if (!ll) {
          blockers.push('Prerequisite LLValidityRecord not found');
        } else {
          if (ll.validityStatus === LLValidityStatus.EXPIRED) {
            blockers.push('Prerequisite LL has expired');
          }
          if (ll.dlEligibleFromDate && todayIso < ll.dlEligibleFromDate) {
            blockers.push(
              `Learner is in LL wait period until ${ll.dlEligibleFromDate}`,
            );
          }
        }
      }

      if (app) {
        const rule = this.licenceRulesService.getVersionById(
          ctx.schoolId,
          app.licenceRuleVersionId,
        );
        const priorAttempts = [...this.officialTests.values()].filter(
          (t) =>
            t.schoolId === ctx.schoolId &&
            t.studentId === params.studentId &&
            t.testType === OfficialTestType.DL_PRACTICAL &&
            t.vehicleCategory === params.vehicleCategory,
        );
        if (rule && rule.maxRetestAttempts !== null && priorAttempts.length >= rule.maxRetestAttempts) {
          blockers.push(
            `Maximum retest attempts (${rule.maxRetestAttempts}) reached`,
          );
        }
        const latestFail = priorAttempts
          .filter((t) => t.officialResult === OfficialTestResult.FAIL)
          .sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
        if (
          latestFail?.nextEligibleRetestDate &&
          todayIso < latestFail.nextEligibleRetestDate
        ) {
          blockers.push(
            `Retest wait period active until ${latestFail.nextEligibleRetestDate}`,
          );
        }
      }
    }

    const modeSetting = await this.settingsService.resolveSetting(
      ctx.schoolId,
      'paymentGateMode',
      params.branchId,
    );
    const gateMode = modeSetting.value as PaymentGateMode;
    const eligibility = await this.paymentGatePort.checkDueBeforeTestEligibility({
      schoolId: ctx.schoolId,
      studentId: params.studentId,
      enrollmentId: params.enrollmentId ?? null,
    });

    let gateStatus = DueBeforeTestGateStatus.CLEAR;
    if (gateMode === PaymentGateMode.NONE) {
      gateStatus = eligibility.hasUnpaidDueBeforeTest
        ? DueBeforeTestGateStatus.NOT_APPLICABLE
        : DueBeforeTestGateStatus.CLEAR;
    } else if (eligibility.hasUnpaidDueBeforeTest) {
      if (gateMode === PaymentGateMode.WARN) {
        gateStatus = DueBeforeTestGateStatus.WARNED_PROCEEDED;
      } else if (gateMode === PaymentGateMode.BLOCK) {
        gateStatus = DueBeforeTestGateStatus.BLOCKED;
        blockers.push(
          `Unpaid dueBeforeTest balance: ${eligibility.unpaidAmount} ${eligibility.currency}`,
        );
      }
    }

    return {
      eligibleToSchedule: blockers.length === 0,
      gateStatus,
      unpaidAmount: eligibility.unpaidAmount,
      currency: eligibility.currency,
      blockers,
    };
  }

  async scheduleOfficialTest(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      studentId: string;
      enrollmentId?: string | null;
      licenceApplicationId: string;
      prerequisiteLlRecordId?: string | null;
      testType: OfficialTestType;
      vehicleCategory: string;
      rtoOfficeName?: string | null;
      rtoAppointmentRef?: string | null;
      scheduledAtUtc: string;
      requestTestVehicle?: boolean;
      testVehicleEndAtUtc?: string;
      preferredVehicleId?: string | null;
      testVehicleReservationId?: string | null;
      overridePaymentGate?: boolean;
      overrideReason?: string | null;
      idempotencyKey: string;
    },
  ): Promise<OfficialLicenceTestDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_DRIVING_TESTS');

    if (
      input.testType === OfficialTestType.LL_ONLINE_THEORY &&
      (input.requestTestVehicle || input.testVehicleReservationId)
    ) {
      throw new Phase14TestError(
        'LL_ONLINE_THEORY tests never reserve a vehicle or driving-test examiner',
      );
    }

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase14.scheduleOfficialTest',
      key: input.idempotencyKey,
      payload: input,
      handler: async () => {
        const scheduledDateIso = input.scheduledAtUtc.slice(0, 10);
        const gateCheck = await this.checkOfficialTestGate(ctx, {
          branchId: input.branchId,
          studentId: input.studentId,
          enrollmentId: input.enrollmentId ?? null,
          licenceApplicationId: input.licenceApplicationId,
          prerequisiteLlRecordId: input.prerequisiteLlRecordId ?? null,
          testType: input.testType,
          vehicleCategory: input.vehicleCategory,
          scheduledDateIso,
        });

        let finalGateStatus = gateCheck.gateStatus;
        let overrideReason: string | null = null;

        const nonPaymentBlockers = gateCheck.blockers.filter(
          (b) => !b.startsWith('Unpaid dueBeforeTest balance:'),
        );
        if (nonPaymentBlockers.length > 0) {
          throw new Phase14TestError(nonPaymentBlockers.join('; '));
        }

        if (gateCheck.gateStatus === DueBeforeTestGateStatus.BLOCKED) {
          if (!input.overridePaymentGate) {
            throw new Phase14TestError(
              `Official test blocked by dueBeforeTest payment gate (${gateCheck.unpaidAmount} ${gateCheck.currency})`,
            );
          }
          await this.authz.authorize(ctx, 'CAN_OVERRIDE_TEST_PAYMENT_GATE');
          if (!input.overrideReason || !input.overrideReason.trim()) {
            throw new Phase14TestError(
              'overrideReason is mandatory when overriding dueBeforeTest payment gate',
            );
          }
          finalGateStatus = DueBeforeTestGateStatus.ADMIN_OVERRIDDEN;
          overrideReason = input.overrideReason.trim();
          await this.auditLog.record({
            ctx,
            action: AuditAction.PLATFORM_ACTION,
            entityType: 'OfficialLicenceTest',
            entityId: input.licenceApplicationId,
            afterMetadata: {
              action: 'PAYMENT_GATE_OVERRIDE',
              reason: overrideReason,
              unpaidAmount: gateCheck.unpaidAmount,
            },
          });
        }

        let preferredSameVehicleId: string | null = null;
        let reservationId: string | null = null;
        if (input.testType === OfficialTestType.DL_PRACTICAL) {
          const history =
            await this.practisedVehiclePort.getMostPractisedVehiclesForStudent({
              schoolId: ctx.schoolId,
              studentId: input.studentId,
            });
          preferredSameVehicleId =
            history.length > 0 ? history[0].vehicleId : null;

          if (input.requestTestVehicle) {
            const endAt =
              input.testVehicleEndAtUtc ??
              new Date(
                new Date(input.scheduledAtUtc).getTime() + 60 * 60_000,
              ).toISOString();
            const booking = await this.schedulingService.createBooking(ctx, {
              branchId: input.branchId,
              bookingType: BookingType.DL_TEST_VEHICLE_RESERVATION,
              officialTestKind: 'DL_PRACTICAL',
              studentId: input.studentId,
              enrollmentId: input.enrollmentId ?? null,
              vehicleId: input.preferredVehicleId ?? preferredSameVehicleId,
              startAtUtc: input.scheduledAtUtc,
              endAtUtc: endAt,
              idempotencyKey: `dl-veh-${input.idempotencyKey}`,
            });
            reservationId = booking.id;
          }
        }

        const priorCount = [...this.officialTests.values()].filter(
          (t) =>
            t.schoolId === ctx.schoolId &&
            t.studentId === input.studentId &&
            t.testType === input.testType &&
            t.vehicleCategory === input.vehicleCategory,
        ).length;

        const now = new Date().toISOString();
        const test: OfficialLicenceTestDto = {
          id: `olt_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          studentId: input.studentId,
          enrollmentId: input.enrollmentId ?? null,
          licenceApplicationId: input.licenceApplicationId,
          prerequisiteLlRecordId: input.prerequisiteLlRecordId ?? null,
          testType: input.testType,
          vehicleCategory: input.vehicleCategory,
          attemptNumber: priorCount + 1,
          rtoOfficeName: input.rtoOfficeName ?? null,
          rtoAppointmentRef: input.rtoAppointmentRef ?? null,
          scheduledAtUtc: input.scheduledAtUtc,
          conductedAtUtc: null,
          testVehicleReservationId: reservationId,
          preferredSameVehicleId,
          dueBeforeTestGateStatus: finalGateStatus,
          dueBeforeTestOverrideReason: overrideReason,
          officialResult: OfficialTestResult.PENDING,
          nextEligibleRetestDate: null,
          resultRecordedById: null,
          resultRecordedAtUtc: null,
          evidenceDocumentId: null,
          remarks: null,
          createdAt: now,
          updatedAt: now,
        };
        this.officialTests.set(test.id, test);
        return test;
      },
    });
    return res.response;
  }

  async recordOfficialTestResult(
    ctx: SchoolOperationContext,
    input: {
      testId: string;
      officialResult: OfficialTestResult;
      conductedAtUtc?: string;
      evidenceDocumentId?: string | null;
      remarks?: string | null;
      sourceProductId?: string | null;
    },
  ): Promise<OfficialLicenceTestDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_RECORD_OFFICIAL_TEST_RESULTS');

    const existing = this.officialTests.get(input.testId);
    if (!existing || existing.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('OfficialLicenceTest not found in school');
    }

    const now = new Date().toISOString();
    const conductedAt = input.conductedAtUtc ?? now;
    let nextEligibleRetestDate: string | null = null;

    if (input.officialResult === OfficialTestResult.FAIL) {
      const app = this.licenceAppService.getApplicationById(
        ctx.schoolId,
        existing.licenceApplicationId,
      );
      const rule = app
        ? this.licenceRulesService.getVersionById(ctx.schoolId, app.licenceRuleVersionId)
        : null;
      const waitDays = rule?.dlTestWaitAfterFailDays ?? 7;
      nextEligibleRetestDate = addDaysToIsoDate(conductedAt.slice(0, 10), waitDays);
    }

    const updated: OfficialLicenceTestDto = {
      ...existing,
      officialResult: input.officialResult,
      conductedAtUtc: conductedAt,
      nextEligibleRetestDate,
      resultRecordedById: ctx.actor.userId,
      resultRecordedAtUtc: now,
      evidenceDocumentId: input.evidenceDocumentId ?? existing.evidenceDocumentId,
      remarks: input.remarks ?? existing.remarks,
      updatedAt: now,
    };
    this.officialTests.set(updated.id, updated);

    const eventType =
      updated.testType === OfficialTestType.LL_ONLINE_THEORY
        ? 'OFFICIAL_LL_TEST_RECORDED'
        : 'OFFICIAL_DL_TEST_RECORDED';

    await this.outbox.enqueueInTransaction(null, {
      eventType,
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: updated.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `olt-res-${updated.id}-${updated.officialResult}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase14-test-service',
      payload: {
        schoolId: ctx.schoolId,
        testId: updated.id,
        studentId: updated.studentId,
        attemptNumber: updated.attemptNumber,
        officialResult: updated.officialResult,
      },
    });

    if (updated.officialResult === OfficialTestResult.PASS) {
      const expectedTrigger =
        updated.testType === OfficialTestType.LL_ONLINE_THEORY
          ? PostPassTrigger.ON_OFFICIAL_LL_PASS
          : PostPassTrigger.ON_OFFICIAL_DL_PASS;
      await this.maybeEmitPostPass(ctx, {
        studentId: updated.studentId,
        enrollmentId: updated.enrollmentId,
        sourceProductId: input.sourceProductId ?? null,
        branchId: updated.branchId,
        expectedTrigger,
        sourceRecordType:
          updated.testType === OfficialTestType.LL_ONLINE_THEORY
            ? 'OFFICIAL_LL_TEST'
            : 'OFFICIAL_DL_TEST',
        sourceRecordId: updated.id,
      });
    }

    return updated;
  }

  private async maybeEmitPostPass(
    ctx: SchoolOperationContext,
    params: {
      studentId: string;
      enrollmentId: string | null;
      sourceProductId: string | null;
      branchId: string;
      expectedTrigger: PostPassTrigger;
      sourceRecordType: 'INTERNAL_ASSESSMENT' | 'OFFICIAL_LL_TEST' | 'OFFICIAL_DL_TEST';
      sourceRecordId: string;
    },
  ): Promise<PostPassWorkflowLogDto | null> {
    const triggerSetting = await this.settingsService.resolveSetting(
      ctx.schoolId,
      'postPassTrigger',
      params.branchId,
    );
    const activeTrigger = triggerSetting.value as PostPassTrigger;
    if (activeTrigger !== params.expectedTrigger) {
      return null;
    }

    const uniqueKey = `${params.studentId}::${activeTrigger}::${params.sourceRecordId}`;
    if (this.postPassUniqueKeys.has(uniqueKey)) {
      return null;
    }

    const reviewSetting = await this.settingsService.resolveSetting(
      ctx.schoolId,
      'reviewRequestUrl',
      params.branchId,
    );
    const offerSetting = await this.settingsService.resolveSetting(
      ctx.schoolId,
      'offerNextCourseOnPass',
      params.branchId,
    );
    const reviewRequestUrl =
      typeof reviewSetting.value === 'string' &&
      reviewSetting.value.startsWith('https://')
        ? reviewSetting.value
        : null;
    const offerNextCourseOnPass = Boolean(offerSetting.value);

    let nextCoursePathwayIds: string[] = [];
    if (offerNextCourseOnPass && params.sourceProductId) {
      const product = this.courseCatalog.getProductById(
        ctx.schoolId,
        params.sourceProductId,
      );
      if (product) {
        nextCoursePathwayIds = product.nextCoursePathways.map(
          (p) => p.targetProductId,
        );
      }
    }

    const log: PostPassWorkflowLogDto = {
      id: `ppl_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      studentId: params.studentId,
      enrollmentId: params.enrollmentId,
      triggerType: activeTrigger,
      sourceRecordType: params.sourceRecordType,
      sourceRecordId: params.sourceRecordId,
      reviewRequestUrlSnapshot: reviewRequestUrl,
      offerNextCourseOnPassSnapshot: offerNextCourseOnPass,
      nextCoursePathwayIds,
      emittedAtUtc: new Date().toISOString(),
    };
    this.postPassUniqueKeys.add(uniqueKey);
    this.postPassLogs.set(log.id, log);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'POST_PASS_WORKFLOW_TRIGGERED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `post-pass-${uniqueKey}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase14-test-service',
      payload: {
        schoolId: ctx.schoolId,
        studentId: params.studentId,
        triggerType: activeTrigger,
        sourceRecordId: params.sourceRecordId,
        offerNextCourseOnPass,
        reviewRequestUrl,
        nextCoursePathwayIds,
      },
    });

    return log;
  }

  async createExtraLessonRecommendation(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      studentId: string;
      enrollmentId?: string | null;
      sourceType: ExtraLessonSourceType;
      sourceRecordId: string;
      recommendedLessonCount: number;
      vehicleCategory: string;
      transmissionType: TransmissionType;
      focusNotes?: string | null;
      pricingProductId?: string | null;
    },
  ): Promise<ExtraLessonRecommendationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS');

    if (input.recommendedLessonCount < 1) {
      throw new Phase14TestError('recommendedLessonCount must be >= 1');
    }

    const now = new Date().toISOString();
    const rec: ExtraLessonRecommendationDto = {
      id: `elr_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      studentId: input.studentId,
      enrollmentId: input.enrollmentId ?? null,
      sourceType: input.sourceType,
      sourceRecordId: input.sourceRecordId,
      recommendedLessonCount: input.recommendedLessonCount,
      vehicleCategory: input.vehicleCategory,
      transmissionType: input.transmissionType,
      focusNotes: input.focusNotes ?? null,
      pricingProductId: input.pricingProductId ?? null,
      status: ExtraLessonStatus.SUGGESTED,
      linkedPurchaseId: null,
      linkedBookingIds: [],
      recommendedById: ctx.actor.userId,
      resolvedById: null,
      resolvedAtUtc: null,
      createdAt: now,
      updatedAt: now,
    };
    this.extraLessons.set(rec.id, rec);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'EXTRA_LESSON_RECOMMENDED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `elr-${rec.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase14-test-service',
      payload: {
        schoolId: ctx.schoolId,
        recommendationId: rec.id,
        studentId: rec.studentId,
        recommendedLessonCount: rec.recommendedLessonCount,
      },
    });

    return rec;
  }

  async updateExtraLessonRecommendation(
    ctx: SchoolOperationContext,
    input: {
      recommendationId: string;
      status: ExtraLessonStatus;
      linkedPurchaseId?: string | null;
      linkedBookingIds?: readonly string[];
    },
  ): Promise<ExtraLessonRecommendationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_DRIVING_TESTS');

    const existing = this.extraLessons.get(input.recommendationId);
    if (!existing || existing.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError(
        'ExtraLessonRecommendation not found in school',
      );
    }

    const now = new Date().toISOString();
    const updated: ExtraLessonRecommendationDto = {
      ...existing,
      status: input.status,
      linkedPurchaseId:
        input.linkedPurchaseId !== undefined
          ? input.linkedPurchaseId
          : existing.linkedPurchaseId,
      linkedBookingIds: input.linkedBookingIds
        ? [...input.linkedBookingIds]
        : existing.linkedBookingIds,
      resolvedById:
        input.status === ExtraLessonStatus.COMPLETED ||
        input.status === ExtraLessonStatus.DECLINED ||
        input.status === ExtraLessonStatus.CANCELLED
          ? ctx.actor.userId
          : existing.resolvedById,
      resolvedAtUtc:
        input.status === ExtraLessonStatus.COMPLETED ||
        input.status === ExtraLessonStatus.DECLINED ||
        input.status === ExtraLessonStatus.CANCELLED
          ? now
          : existing.resolvedAtUtc,
      updatedAt: now,
    };
    this.extraLessons.set(updated.id, updated);
    return updated;
  }

  async listOfficialTests(
    ctx: SchoolOperationContext,
    filter?: {
      testType?: OfficialTestType;
      studentId?: string;
      gateStatus?: DueBeforeTestGateStatus;
    },
  ): Promise<OfficialLicenceTestDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_DRIVING_TESTS');
    return [...this.officialTests.values()].filter(
      (t) =>
        t.schoolId === ctx.schoolId &&
        (!filter?.testType || t.testType === filter.testType) &&
        (!filter?.studentId || t.studentId === filter.studentId) &&
        (!filter?.gateStatus || t.dueBeforeTestGateStatus === filter.gateStatus),
    );
  }

  listPostPassLogs(schoolId: string): PostPassWorkflowLogDto[] {
    return [...this.postPassLogs.values()].filter((l) => l.schoolId === schoolId);
  }
}
