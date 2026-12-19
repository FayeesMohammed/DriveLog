import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, MembershipKind, QuestionDifficulty, QuestionType, SchoolRole, SystemRoleKey, TheoryReadinessStatus, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, EventSchemaRegistry, IdempotencyService, InMemoryAuditLogService, RolesService, SessionService, TheoryError, TheoryService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE12_UI_PAGES } from '@driveflow/web';
describe('Phase 12: Theory Syllabus, Multilingual Question Bank, Mock Tests & Theory-Ready Queue', () => {
    it('5.1-5.6 Hides answer keys pre-submit, scores server-side idempotently, and populates Theory-Ready Learners queue', async () => {
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-12', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const presetsA = roles.seedSchoolPresets(fixtures.schools.schoolA.id);
        phase2Store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        // Seed Student with STUDENT preset (holds CAN_TAKE_MOCK_TESTS)
        phase2Store.memberships.set('mem-stu-12', {
            id: 'mem-stu-12',
            userId: 'stu-user-12',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STUDENT,
            role: SchoolRole.STUDENT,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-stu-12',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.STUDENT).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const theorySvc = new TheoryService(authz, idempotency, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const studentCtx = {
            ...adminCtx,
            actor: { userId: 'stu-user-12', isSystem: false, schoolRole: SchoolRole.STUDENT },
        };
        const branch1 = fixtures.branches.schoolABranch1.id;
        // 1. Publish versioned content
        const content = await theorySvc.publishContentVersion(adminCtx, {
            title: 'Road Signs & Signals',
            licenceCategory: 'LMV',
            jurisdictionCode: 'IN-KL',
            lessonCount: 4,
        });
        // 2. Publish multilingual questions
        const q1 = await theorySvc.publishQuestionVersion(adminCtx, {
            topicId: 'topic-signs',
            language: 'en',
            questionType: QuestionType.SINGLE_CHOICE,
            difficulty: QuestionDifficulty.EASY,
            licenceCategory: 'LMV',
            prompt: 'What does an octagonal red sign mean?',
            options: [
                { key: 'A', text: 'Stop' },
                { key: 'B', text: 'Yield' },
            ],
            correctOptionKeys: ['A'],
            explanation: 'Octagonal red sign always means STOP.',
        });
        const q2 = await theorySvc.publishQuestionVersion(adminCtx, {
            topicId: 'topic-speed',
            language: 'en',
            questionType: QuestionType.TRUE_FALSE,
            difficulty: QuestionDifficulty.MEDIUM,
            licenceCategory: 'LMV',
            prompt: 'School zones require reduced speed.',
            options: [
                { key: 'T', text: 'True' },
                { key: 'F', text: 'False' },
            ],
            correctOptionKeys: ['T'],
            explanation: 'Always slow down in school zones.',
        });
        const { mockTestId } = await theorySvc.createMockTest(adminCtx, {
            title: 'LL Practice Test 1',
            durationMinutes: 15,
            passingScorePercent: 50,
            maxAttempts: 1,
            questionVersionIds: [q1.id, q2.id],
        });
        // 3. Complete module & start attempt as Student (verify answer keys NOT exposed to client)
        await theorySvc.markModuleCompleted(adminCtx, branch1, 'stu-12', content.moduleId);
        const clientAttempt = await theorySvc.startMockAttempt(studentCtx, {
            branchId: branch1,
            mockTestId,
            studentId: 'stu-12',
        });
        assert.equal(clientAttempt.questions.length, 2);
        assert.equal('correctOptionKeys' in clientAttempt.questions[0], false);
        assert.equal('explanation' in clientAttempt.questions[0], false);
        // Max attempts enforced
        await assert.rejects(() => theorySvc.startMockAttempt(studentCtx, {
            branchId: branch1,
            mockTestId,
            studentId: 'stu-12',
        }), TheoryError);
        // 4. Server-side idempotent scoring
        const res1 = await theorySvc.submitMockAttempt(studentCtx, {
            idempotencyKey: 'sub-12-1',
            attemptId: clientAttempt.attemptId,
            answers: {
                [q1.id]: ['A'],
                [q2.id]: ['F'],
            },
        });
        const res2 = await theorySvc.submitMockAttempt(studentCtx, {
            idempotencyKey: 'sub-12-1',
            attemptId: clientAttempt.attemptId,
            answers: {
                [q1.id]: ['A'],
                [q2.id]: ['F'],
            },
        });
        assert.equal(res1.scorePercent, 50);
        assert.equal(res1.passed, true);
        assert.deepEqual(res1.weakTopics, ['topic-speed']);
        assert.equal(res2.finalizedAtUtc, res1.finalizedAtUtc);
        // 5. Staff Theory-Ready Learners queue surfaces ready learner
        const queue = await theorySvc.getTheoryReadyQueue(adminCtx, branch1);
        assert.equal(queue.length, 1);
        assert.equal(queue[0].studentId, 'stu-12');
        assert.equal(queue[0].readinessStatus, TheoryReadinessStatus.READY_FOR_REVIEW);
        assert.equal(PHASE12_UI_PAGES.length, 5);
    });
});
//# sourceMappingURL=theory-and-mock-tests.test.js.map