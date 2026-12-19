import crypto from 'node:crypto';
import {
  IAuditLogService,
  IIdempotencyService,
  IOutboxService,
  MockTestAttemptClientDto,
  MockTestAttemptResultDto,
  MockTestAttemptStatus,
  MockTestQuestionFeedbackDto,
  PriorityClass,
  QuestionDifficulty,
  QuestionType,
  SchoolOperationContext,
  TheoryContentVersionDto,
  TheoryLearningProgressDto,
  TheoryQuestionVersionDto,
  TheoryReadinessStatus,
  TheoryReadyLearnerQueueItemDto,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class TheoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TheoryError';
  }
}

interface StoredMockTest {
  id: string;
  schoolId: string;
  title: string;
  durationMinutes: number;
  passingScorePercent: number;
  maxAttempts: number | null;
  questionVersionIds: string[];
  requiredModuleIds: string[];
}

interface StoredMockAttempt {
  id: string;
  schoolId: string;
  branchId: string;
  mockTestId: string;
  studentId: string;
  status: MockTestAttemptStatus;
  durationMinutes: number;
  passingScorePercent: number;
  startedAtUtc: string;
  questionSnapshot: TheoryQuestionVersionDto[];
  result: MockTestAttemptResultDto | null;
}

export class TheoryService {
  private readonly contentVersions = new Map<string, TheoryContentVersionDto[]>();
  private readonly questionVersions = new Map<string, TheoryQuestionVersionDto>();
  private readonly mockTests = new Map<string, StoredMockTest>();
  private readonly attempts = new Map<string, StoredMockAttempt>();
  private readonly progressByStudent = new Map<string, TheoryLearningProgressDto>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  async publishContentVersion(
    ctx: SchoolOperationContext,
    params: {
      moduleId?: string;
      title: string;
      licenceCategory: string;
      jurisdictionCode: string;
      lessonCount: number;
    },
  ): Promise<TheoryContentVersionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_THEORY_CONTENT');

    const moduleId = params.moduleId ?? `mod_${crypto.randomUUID()}`;
    const list = this.contentVersions.get(moduleId) ?? [];
    const ver: TheoryContentVersionDto = {
      id: `tcv_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      moduleId,
      title: params.title,
      licenceCategory: params.licenceCategory,
      jurisdictionCode: params.jurisdictionCode,
      versionNumber: list.length + 1,
      lessonCount: params.lessonCount,
      publishedAtUtc: new Date().toISOString(),
    };
    list.push(ver);
    this.contentVersions.set(moduleId, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'THEORY_CONTENT_PUBLISHED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `tcv-${ver.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'theory-service',
      payload: { schoolId: ctx.schoolId, contentVersionId: ver.id },
    });

    return ver;
  }

  async publishQuestionVersion(
    ctx: SchoolOperationContext,
    params: {
      questionId?: string;
      topicId: string;
      language: string;
      questionType: QuestionType;
      difficulty: QuestionDifficulty;
      licenceCategory: string;
      prompt: string;
      options: readonly { key: string; text: string }[];
      correctOptionKeys: readonly string[];
      explanation: string;
    },
  ): Promise<TheoryQuestionVersionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_QUESTION_BANK');

    const questionId = params.questionId ?? `tq_${crypto.randomUUID()}`;
    const existingCount = [...this.questionVersions.values()].filter(
      (q) => q.questionId === questionId && q.schoolId === ctx.schoolId,
    ).length;

    const qv: TheoryQuestionVersionDto = {
      id: `tqv_${crypto.randomUUID()}`,
      questionId,
      schoolId: ctx.schoolId,
      topicId: params.topicId,
      language: params.language,
      questionType: params.questionType,
      difficulty: params.difficulty,
      licenceCategory: params.licenceCategory,
      prompt: params.prompt,
      options: [...params.options],
      correctOptionKeys: [...params.correctOptionKeys],
      explanation: params.explanation,
      versionNumber: existingCount + 1,
    };
    this.questionVersions.set(qv.id, qv);
    return qv;
  }

  async createMockTest(
    ctx: SchoolOperationContext,
    params: {
      title: string;
      durationMinutes: number;
      passingScorePercent: number;
      maxAttempts?: number | null;
      questionVersionIds: readonly string[];
      requiredModuleIds?: readonly string[];
    },
  ): Promise<{ mockTestId: string }> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_MOCK_TESTS');

    for (const qvid of params.questionVersionIds) {
      const q = this.questionVersions.get(qvid);
      if (!q || q.schoolId !== ctx.schoolId) {
        throw new TenantAuthorizationError(`Question ${qvid} not found in school`);
      }
    }

    const id = `mt_${crypto.randomUUID()}`;
    this.mockTests.set(id, {
      id,
      schoolId: ctx.schoolId,
      title: params.title,
      durationMinutes: params.durationMinutes,
      passingScorePercent: params.passingScorePercent,
      maxAttempts: params.maxAttempts ?? null,
      questionVersionIds: [...params.questionVersionIds],
      requiredModuleIds: [...(params.requiredModuleIds ?? [])],
    });
    return { mockTestId: id };
  }

  /**
   * Starts a mock test attempt and snapshots questions.
   * Answer keys and explanations are strictly omitted from the returned client DTO.
   */
  async startMockAttempt(
    ctx: SchoolOperationContext,
    params: {
      branchId: string;
      mockTestId: string;
      studentId: string;
    },
  ): Promise<MockTestAttemptClientDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_TAKE_MOCK_TESTS');

    const mt = this.mockTests.get(params.mockTestId);
    if (!mt || mt.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Mock test not found in school');
    }

    if (mt.maxAttempts !== null) {
      const prior = [...this.attempts.values()].filter(
        (a) =>
          a.schoolId === ctx.schoolId &&
          a.mockTestId === mt.id &&
          a.studentId === params.studentId,
      ).length;
      if (prior >= mt.maxAttempts) {
        throw new TheoryError('Maximum mock test attempts reached');
      }
    }

    const snapshot = mt.questionVersionIds.map((id) => this.questionVersions.get(id)!);
    const attempt: StoredMockAttempt = {
      id: `mta_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      mockTestId: mt.id,
      studentId: params.studentId,
      status: MockTestAttemptStatus.IN_PROGRESS,
      durationMinutes: mt.durationMinutes,
      passingScorePercent: mt.passingScorePercent,
      startedAtUtc: new Date().toISOString(),
      questionSnapshot: snapshot,
      result: null,
    };
    this.attempts.set(attempt.id, attempt);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'MOCK_TEST_STARTED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `mt-start-${attempt.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'theory-service',
      payload: {
        schoolId: ctx.schoolId,
        attemptId: attempt.id,
        studentId: params.studentId,
      },
    });

    return {
      attemptId: attempt.id,
      mockTestId: mt.id,
      schoolId: ctx.schoolId,
      studentId: params.studentId,
      status: attempt.status,
      durationMinutes: attempt.durationMinutes,
      startedAtUtc: attempt.startedAtUtc,
      questions: snapshot.map((q) => ({
        questionVersionId: q.id,
        topicId: q.topicId,
        questionType: q.questionType,
        prompt: q.prompt,
        options: q.options,
      })),
    };
  }

  /**
   * Server-side idempotent scoring of a mock test attempt.
   */
  async submitMockAttempt(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      attemptId: string;
      answers: Readonly<Record<string, readonly string[]>>;
    },
  ): Promise<MockTestAttemptResultDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_TAKE_MOCK_TESTS');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase12.submitMockAttempt',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const attempt = this.attempts.get(params.attemptId);
        if (!attempt || attempt.schoolId !== ctx.schoolId) {
          throw new TenantAuthorizationError('Mock attempt not found in school');
        }
        if (attempt.result) {
          return attempt.result;
        }

        let correctCount = 0;
        const weakTopicSet = new Set<string>();
        const feedback: MockTestQuestionFeedbackDto[] = attempt.questionSnapshot.map((q) => {
          const selected = [...(params.answers[q.id] ?? [])].sort();
          const expected = [...q.correctOptionKeys].sort();
          const isCorrect =
            selected.length === expected.length &&
            selected.every((v, idx) => v === expected[idx]);
          if (isCorrect) {
            correctCount += 1;
          } else {
            weakTopicSet.add(q.topicId);
          }
          return {
            questionVersionId: q.id,
            topicId: q.topicId,
            selectedOptionKeys: selected,
            correctOptionKeys: expected,
            isCorrect,
            explanation: q.explanation,
          };
        });

        const total = attempt.questionSnapshot.length;
        const scorePercent = total === 0 ? 0 : Math.round((correctCount / total) * 100);
        const passed = scorePercent >= attempt.passingScorePercent;
        const now = new Date().toISOString();

        const result: MockTestAttemptResultDto = {
          attemptId: attempt.id,
          schoolId: ctx.schoolId,
          studentId: attempt.studentId,
          scorePercent,
          passed,
          weakTopics: [...weakTopicSet],
          feedback,
          finalizedAtUtc: now,
        };

        attempt.status = MockTestAttemptStatus.SUBMITTED;
        attempt.result = result;

        await this.updateProgressFromMockResult(
          ctx,
          attempt.branchId,
          attempt.studentId,
          scorePercent,
          passed,
        );

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'MOCK_TEST_SUBMITTED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: attempt.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `mt-sub-${attempt.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'theory-service',
          payload: { schoolId: ctx.schoolId, attemptId: attempt.id },
        });

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'MOCK_TEST_RESULT_FINALIZED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: attempt.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `mt-res-${attempt.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'theory-service',
          payload: {
            schoolId: ctx.schoolId,
            attemptId: attempt.id,
            scorePercent,
          },
        });

        return result;
      },
    });

    return res.response;
  }

  async markModuleCompleted(
    ctx: SchoolOperationContext,
    branchId: string,
    studentId: string,
    moduleId: string,
  ): Promise<TheoryLearningProgressDto> {
    assertSchoolContext(ctx);
    const key = `${ctx.schoolId}::${studentId}`;
    const existing = this.progressByStudent.get(key) ?? {
      id: `tlp_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId,
      studentId,
      completedModuleIds: [],
      latestMockScorePercent: null,
      passingMockAttempts: 0,
      readinessStatus: TheoryReadinessStatus.IN_PROGRESS,
      updatedAtUtc: new Date().toISOString(),
    };

    const completedModuleIds = existing.completedModuleIds.includes(moduleId)
      ? existing.completedModuleIds
      : [...existing.completedModuleIds, moduleId];

    const updated: TheoryLearningProgressDto = {
      ...existing,
      completedModuleIds,
      readinessStatus: this.computeReadiness(
        completedModuleIds.length,
        existing.latestMockScorePercent,
        existing.passingMockAttempts,
      ),
      updatedAtUtc: new Date().toISOString(),
    };
    this.progressByStudent.set(key, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'THEORY_MODULE_COMPLETED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `tmod-${studentId}-${moduleId}`,
      priority: PriorityClass.NORMAL,
      producer: 'theory-service',
      payload: { schoolId: ctx.schoolId, studentId, moduleId },
    });

    return updated;
  }

  private computeReadiness(
    completedModules: number,
    latestScore: number | null,
    passingAttempts: number,
  ): TheoryReadinessStatus {
    if (completedModules === 0 && latestScore === null) {
      return TheoryReadinessStatus.NOT_STARTED;
    }
    if (passingAttempts >= 1 && completedModules >= 1) {
      return TheoryReadinessStatus.READY_FOR_REVIEW;
    }
    if (latestScore !== null && latestScore < 60) {
      return TheoryReadinessStatus.REVISION_REQUIRED;
    }
    return TheoryReadinessStatus.IN_PROGRESS;
  }

  private async updateProgressFromMockResult(
    ctx: SchoolOperationContext,
    branchId: string,
    studentId: string,
    scorePercent: number,
    passed: boolean,
  ): Promise<void> {
    const key = `${ctx.schoolId}::${studentId}`;
    const existing = this.progressByStudent.get(key) ?? {
      id: `tlp_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId,
      studentId,
      completedModuleIds: [],
      latestMockScorePercent: null,
      passingMockAttempts: 0,
      readinessStatus: TheoryReadinessStatus.NOT_STARTED,
      updatedAtUtc: new Date().toISOString(),
    };

    const passingMockAttempts = existing.passingMockAttempts + (passed ? 1 : 0);
    const nextReadiness = this.computeReadiness(
      existing.completedModuleIds.length,
      scorePercent,
      passingMockAttempts,
    );

    this.progressByStudent.set(key, {
      ...existing,
      latestMockScorePercent: scorePercent,
      passingMockAttempts,
      readinessStatus: nextReadiness,
      updatedAtUtc: new Date().toISOString(),
    });

    if (nextReadiness !== existing.readinessStatus) {
      await this.outbox.enqueueInTransaction(null, {
        eventType: 'THEORY_READINESS_CHANGED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `trc-${studentId}-${nextReadiness}-${Date.now()}`,
        priority: PriorityClass.NORMAL,
        producer: 'theory-service',
        payload: {
          schoolId: ctx.schoolId,
          studentId,
          readinessStatus: nextReadiness,
        },
      });
    }
  }

  /**
   * Staff "Theory-Ready Learners" Queue for Phase 13/14 LL test scheduling.
   */
  async getTheoryReadyQueue(
    ctx: SchoolOperationContext,
    branchId?: string | null,
  ): Promise<TheoryReadyLearnerQueueItemDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_THEORY_PROGRESS');

    const out: TheoryReadyLearnerQueueItemDto[] = [];
    for (const p of this.progressByStudent.values()) {
      if (p.schoolId !== ctx.schoolId) continue;
      if (branchId && p.branchId !== branchId) continue;
      if (
        p.readinessStatus === TheoryReadinessStatus.READY_FOR_REVIEW ||
        p.readinessStatus === TheoryReadinessStatus.REVIEW_RECOMMENDED
      ) {
        out.push({
          studentId: p.studentId,
          branchId: p.branchId,
          readinessStatus: p.readinessStatus,
          latestMockScorePercent: p.latestMockScorePercent,
          passingMockAttempts: p.passingMockAttempts,
          completedModulesCount: p.completedModuleIds.length,
        });
      }
    }
    return out;
  }
}
