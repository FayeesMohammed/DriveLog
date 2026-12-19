import { IAuditLogService, IIdempotencyService, IOutboxService, MockTestAttemptClientDto, MockTestAttemptResultDto, QuestionDifficulty, QuestionType, SchoolOperationContext, TheoryContentVersionDto, TheoryLearningProgressDto, TheoryQuestionVersionDto, TheoryReadyLearnerQueueItemDto } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
export declare class TheoryError extends Error {
    constructor(message: string);
}
export declare class TheoryService {
    private readonly authz;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly contentVersions;
    private readonly questionVersions;
    private readonly mockTests;
    private readonly attempts;
    private readonly progressByStudent;
    constructor(authz: AuthorizationService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    publishContentVersion(ctx: SchoolOperationContext, params: {
        moduleId?: string;
        title: string;
        licenceCategory: string;
        jurisdictionCode: string;
        lessonCount: number;
    }): Promise<TheoryContentVersionDto>;
    publishQuestionVersion(ctx: SchoolOperationContext, params: {
        questionId?: string;
        topicId: string;
        language: string;
        questionType: QuestionType;
        difficulty: QuestionDifficulty;
        licenceCategory: string;
        prompt: string;
        options: readonly {
            key: string;
            text: string;
        }[];
        correctOptionKeys: readonly string[];
        explanation: string;
    }): Promise<TheoryQuestionVersionDto>;
    createMockTest(ctx: SchoolOperationContext, params: {
        title: string;
        durationMinutes: number;
        passingScorePercent: number;
        maxAttempts?: number | null;
        questionVersionIds: readonly string[];
        requiredModuleIds?: readonly string[];
    }): Promise<{
        mockTestId: string;
    }>;
    /**
     * Starts a mock test attempt and snapshots questions.
     * Answer keys and explanations are strictly omitted from the returned client DTO.
     */
    startMockAttempt(ctx: SchoolOperationContext, params: {
        branchId: string;
        mockTestId: string;
        studentId: string;
    }): Promise<MockTestAttemptClientDto>;
    /**
     * Server-side idempotent scoring of a mock test attempt.
     */
    submitMockAttempt(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        attemptId: string;
        answers: Readonly<Record<string, readonly string[]>>;
    }): Promise<MockTestAttemptResultDto>;
    markModuleCompleted(ctx: SchoolOperationContext, branchId: string, studentId: string, moduleId: string): Promise<TheoryLearningProgressDto>;
    private computeReadiness;
    private updateProgressFromMockResult;
    /**
     * Staff "Theory-Ready Learners" Queue for Phase 13/14 LL test scheduling.
     */
    getTheoryReadyQueue(ctx: SchoolOperationContext, branchId?: string | null): Promise<TheoryReadyLearnerQueueItemDto[]>;
}
//# sourceMappingURL=theory.service.d.ts.map