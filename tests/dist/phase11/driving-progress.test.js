import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, FakeInternalAssessmentLookupAdapter, FeedbackVisibility, GuardianLinkFlag, MembershipKind, Phase14AssessmentOutcome, ReadinessStatus, SchoolRole, SkillProficiencyLevel, SystemRoleKey, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, DrivingProgressService, EventSchemaRegistry, ForbiddenError, IdempotencyService, InMemoryAuditLogService, RolesService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE11_UI_VIEWS } from '@driveflow/web';
describe('Phase 11: Driving Progress, Versioned Skill Catalogue, Guardian View & Phase 14 Integration', () => {
    it('5.1-5.6 Versioned skills, permanent instructor attribution, guardian visibility gating, covering instructor quick-glance & Phase 14 outcome display', async () => {
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-11', audit);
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
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        const internalAssessments = new FakeInternalAssessmentLookupAdapter();
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), guardianLinks, audit);
        const progressSvc = new DrivingProgressService(authz, guardianLinks, internalAssessments, idempotency, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        // 1. Publish versioned skills
        const sPark = await progressSvc.publishSkillVersion(adminCtx, {
            categoryName: 'Parking',
            skillName: 'Reverse Parallel Parking',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            minimumRequiredProficiency: SkillProficiencyLevel.COMPETENT,
        });
        const sHill = await progressSvc.publishSkillVersion(adminCtx, {
            categoryName: 'Control',
            skillName: 'Hill Start',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            minimumRequiredProficiency: SkillProficiencyLevel.COMPETENT,
        });
        // 2. Initialize progress & attach Phase 14 internal assessment result
        const prg = await progressSvc.initializeProgressForEnrollment(adminCtx, {
            branchId: branch1,
            studentId: 'stu-11',
            enrollmentId: 'enr-11',
            totalPlannedLessons: 20,
        });
        internalAssessments.setLatestAssessment(fixtures.schools.schoolA.id, 'stu-11', 'enr-11', {
            assessmentId: 'ia-1',
            outcome: Phase14AssessmentOutcome.NEEDS_IMPROVEMENT,
            assessedAtUtc: '2026-04-10T10:00:00.000Z',
            assessorId: 'assessor-1',
            summaryNotes: 'Practice hill starts',
        });
        // 3. Record skill assessments (preserves original instructorId)
        const ska1 = await progressSvc.recordSkillAssessment(adminCtx, {
            idempotencyKey: 'ska-1',
            progressId: prg.id,
            skillId: sPark.skillId,
            instructorId: 'inst-original',
            phase10ExecutionId: 'exec-1',
            proficiencyLevel: SkillProficiencyLevel.DEVELOPING,
            observationNotes: 'Needs mirror check',
        });
        await progressSvc.recordSkillAssessment(adminCtx, {
            idempotencyKey: 'ska-2',
            progressId: prg.id,
            skillId: sHill.skillId,
            instructorId: 'inst-substitute',
            phase10ExecutionId: 'exec-2',
            proficiencyLevel: SkillProficiencyLevel.COMPETENT,
        });
        assert.equal(ska1.instructorId, 'inst-original');
        const afterLesson = await progressSvc.incrementCompletedLesson(adminCtx, prg.id);
        assert.equal(afterLesson.completedPracticalLessons, 1);
        assert.equal(afterLesson.readinessStatus, ReadinessStatus.REQUIRES_PRACTICE);
        assert.equal(afterLesson.latestInternalAssessment?.outcome, Phase14AssessmentOutcome.NEEDS_IMPROVEMENT);
        // 4. Feedback visibility: INTERNAL_STAFF vs GUARDIAN
        await progressSvc.addFeedback(adminCtx, {
            progressId: prg.id,
            instructorId: 'inst-original',
            visibility: FeedbackVisibility.INTERNAL_STAFF,
            message: 'Private instructor coordination note',
        });
        await progressSvc.addFeedback(adminCtx, {
            progressId: prg.id,
            instructorId: 'inst-original',
            visibility: FeedbackVisibility.GUARDIAN,
            message: 'Doing great on steering, practicing reverse parking next.',
        });
        // 5. Instructor Quick-Glance View
        const quickGlance = await progressSvc.getInstructorQuickGlance(adminCtx, prg.id);
        assert.deepEqual(quickGlance.weakSkills, ['Reverse Parallel Parking']);
        assert.equal(quickGlance.visibleFeedback.length, 2);
        // 6. Guardian Progress Dashboard gated by Phase 6 link & hides INTERNAL_STAFF notes
        const guardCtx = {
            ...adminCtx,
            actor: { userId: 'guard-11', isSystem: false, schoolRole: SchoolRole.GUARDIAN },
        };
        await assert.rejects(() => progressSvc.getGuardianProgressView(guardCtx, prg.id), ForbiddenError);
        guardianLinks.setLinks(fixtures.schools.schoolA.id, 'guard-11', [
            { studentId: 'stu-11', enabled: true, flags: [GuardianLinkFlag.VIEW_TRAINING] },
        ]);
        const guardView = await progressSvc.getGuardianProgressView(guardCtx, prg.id);
        assert.deepEqual(guardView.weakSkills, ['Reverse Parallel Parking']);
        assert.deepEqual(guardView.strongSkills, ['Hill Start']);
        assert.equal(guardView.guardianFeedback.length, 1);
        assert.equal(guardView.guardianFeedback[0].visibility, FeedbackVisibility.GUARDIAN);
        assert.equal(PHASE11_UI_VIEWS.length, 4);
    });
});
//# sourceMappingURL=driving-progress.test.js.map