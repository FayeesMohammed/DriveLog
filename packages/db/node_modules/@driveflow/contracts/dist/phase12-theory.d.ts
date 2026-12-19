export declare enum QuestionType {
    SINGLE_CHOICE = "SINGLE_CHOICE",
    MULTIPLE_CHOICE = "MULTIPLE_CHOICE",
    TRUE_FALSE = "TRUE_FALSE",
    IMAGE_BASED = "IMAGE_BASED",
    SCENARIO_BASED = "SCENARIO_BASED"
}
export declare enum QuestionDifficulty {
    EASY = "EASY",
    MEDIUM = "MEDIUM",
    HARD = "HARD"
}
export declare enum MockTestAttemptStatus {
    IN_PROGRESS = "IN_PROGRESS",
    SUBMITTED = "SUBMITTED",
    EXPIRED = "EXPIRED"
}
export declare enum TheoryReadinessStatus {
    NOT_STARTED = "NOT_STARTED",
    IN_PROGRESS = "IN_PROGRESS",
    REVISION_REQUIRED = "REVISION_REQUIRED",
    REVIEW_RECOMMENDED = "REVIEW_RECOMMENDED",
    READY_FOR_REVIEW = "READY_FOR_REVIEW"
}
export interface TheoryContentVersionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly moduleId: string;
    readonly title: string;
    readonly licenceCategory: string;
    readonly jurisdictionCode: string;
    readonly versionNumber: number;
    readonly lessonCount: number;
    readonly publishedAtUtc: string;
}
export interface TheoryQuestionVersionDto {
    readonly id: string;
    readonly questionId: string;
    readonly schoolId: string;
    readonly topicId: string;
    readonly language: string;
    readonly questionType: QuestionType;
    readonly difficulty: QuestionDifficulty;
    readonly licenceCategory: string;
    readonly prompt: string;
    readonly options: readonly {
        readonly key: string;
        readonly text: string;
    }[];
    readonly correctOptionKeys: readonly string[];
    readonly explanation: string;
    readonly versionNumber: number;
}
/**
 * Sanitized client DTO: never exposes correctOptionKeys or explanation before submission.
 */
export interface MockTestAttemptQuestionClientDto {
    readonly questionVersionId: string;
    readonly topicId: string;
    readonly questionType: QuestionType;
    readonly prompt: string;
    readonly options: readonly {
        readonly key: string;
        readonly text: string;
    }[];
}
export interface MockTestAttemptClientDto {
    readonly attemptId: string;
    readonly mockTestId: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly status: MockTestAttemptStatus;
    readonly durationMinutes: number;
    readonly startedAtUtc: string;
    readonly questions: readonly MockTestAttemptQuestionClientDto[];
}
export interface MockTestQuestionFeedbackDto {
    readonly questionVersionId: string;
    readonly topicId: string;
    readonly selectedOptionKeys: readonly string[];
    readonly correctOptionKeys: readonly string[];
    readonly isCorrect: boolean;
    readonly explanation: string;
}
export interface MockTestAttemptResultDto {
    readonly attemptId: string;
    readonly schoolId: string;
    readonly studentId: string;
    readonly scorePercent: number;
    readonly passed: boolean;
    readonly weakTopics: readonly string[];
    readonly feedback: readonly MockTestQuestionFeedbackDto[];
    readonly finalizedAtUtc: string;
}
export interface TheoryLearningProgressDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly studentId: string;
    readonly completedModuleIds: readonly string[];
    readonly latestMockScorePercent: number | null;
    readonly passingMockAttempts: number;
    readonly readinessStatus: TheoryReadinessStatus;
    readonly updatedAtUtc: string;
}
export interface TheoryReadyLearnerQueueItemDto {
    readonly studentId: string;
    readonly branchId: string;
    readonly readinessStatus: TheoryReadinessStatus;
    readonly latestMockScorePercent: number | null;
    readonly passingMockAttempts: number;
    readonly completedModulesCount: number;
}
//# sourceMappingURL=phase12-theory.d.ts.map