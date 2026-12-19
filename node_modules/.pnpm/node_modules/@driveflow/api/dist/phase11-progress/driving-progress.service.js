import crypto from 'node:crypto';
import { FeedbackVisibility, GuardianLinkFlag, PriorityClass, ReadinessStatus, SkillProficiencyLevel, } from '@driveflow/contracts';
import { ForbiddenError } from '../authorization/authorization.service.js';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
const PROFICIENCY_RANK = {
    [SkillProficiencyLevel.NOT_INTRODUCED]: 0,
    [SkillProficiencyLevel.INTRODUCED]: 1,
    [SkillProficiencyLevel.DEVELOPING]: 2,
    [SkillProficiencyLevel.COMPETENT]: 3,
    [SkillProficiencyLevel.PROFICIENT]: 4,
};
export class DrivingProgressService {
    authz;
    guardianLinks;
    internalAssessments;
    idempotency;
    auditLog;
    outbox;
    skillVersions = new Map();
    progressRecords = new Map();
    assessments = [];
    feedbacks = [];
    constructor(authz, guardianLinks, internalAssessments, idempotency, auditLog, outbox) {
        this.authz = authz;
        this.guardianLinks = guardianLinks;
        this.internalAssessments = internalAssessments;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    async publishSkillVersion(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SKILL_CATALOGUE');
        const skillId = params.skillId ?? `skl_${crypto.randomUUID()}`;
        const list = this.skillVersions.get(skillId) ?? [];
        const versionNumber = list.length + 1;
        const ver = {
            id: `skv_${crypto.randomUUID()}`,
            skillId,
            schoolId: ctx.schoolId,
            categoryName: params.categoryName,
            skillName: params.skillName,
            vehicleCategory: params.vehicleCategory,
            minimumRequiredProficiency: params.minimumRequiredProficiency ?? SkillProficiencyLevel.COMPETENT,
            versionNumber,
            createdAtUtc: new Date().toISOString(),
        };
        list.push(ver);
        this.skillVersions.set(skillId, list);
        return ver;
    }
    async initializeProgressForEnrollment(ctx, params) {
        assertSchoolContext(ctx);
        const existing = [...this.progressRecords.values()].find((p) => p.schoolId === ctx.schoolId && p.enrollmentId === params.enrollmentId);
        if (existing)
            return existing;
        const progress = {
            id: `prg_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: params.branchId,
            studentId: params.studentId,
            enrollmentId: params.enrollmentId,
            completedPracticalLessons: 0,
            totalPlannedLessons: params.totalPlannedLessons,
            readinessStatus: ReadinessStatus.NOT_STARTED,
            latestInternalAssessment: null,
            updatedAtUtc: new Date().toISOString(),
        };
        this.progressRecords.set(progress.id, progress);
        return progress;
    }
    /**
     * Append-only skill assessment; preserves instructorId permanently even after handover.
     */
    async recordSkillAssessment(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_SKILL_ASSESSMENTS');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase11.recordSkillAssessment',
            key: params.idempotencyKey,
            payload: params,
            handler: async () => {
                const prg = this.progressRecords.get(params.progressId);
                if (!prg || prg.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('DrivingProgress not found in school');
                }
                const versions = this.skillVersions.get(params.skillId) ?? [];
                const latestSkill = versions[versions.length - 1];
                if (!latestSkill || latestSkill.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('Skill definition not found in school');
                }
                const entry = {
                    id: `ska_${crypto.randomUUID()}`,
                    schoolId: ctx.schoolId,
                    progressId: prg.id,
                    studentId: prg.studentId,
                    skillId: params.skillId,
                    skillVersion: latestSkill.versionNumber,
                    instructorId: params.instructorId,
                    phase10ExecutionId: params.phase10ExecutionId,
                    proficiencyLevel: params.proficiencyLevel,
                    observationNotes: params.observationNotes ?? null,
                    assessedAtUtc: new Date().toISOString(),
                };
                this.assessments.push(entry);
                await this.recomputeReadiness(ctx, prg.id);
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'SKILL_ASSESSMENT_CREATED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: prg.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `ska-${entry.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'driving-progress-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        studentId: prg.studentId,
                        skillId: params.skillId,
                        instructorId: params.instructorId,
                    },
                });
                return entry;
            },
        });
        return res.response;
    }
    async addFeedback(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_INSTRUCTOR_FEEDBACK');
        const prg = this.progressRecords.get(params.progressId);
        if (!prg || prg.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('DrivingProgress not found in school');
        }
        const fb = {
            id: `pfb_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            progressId: prg.id,
            studentId: prg.studentId,
            instructorId: params.instructorId,
            visibility: params.visibility,
            message: params.message,
            createdAtUtc: new Date().toISOString(),
        };
        this.feedbacks.push(fb);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'INSTRUCTOR_FEEDBACK_CREATED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: prg.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `pfb-${fb.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'driving-progress-service',
            payload: {
                schoolId: ctx.schoolId,
                feedbackId: fb.id,
                visibility: fb.visibility,
            },
        });
        return fb;
    }
    async incrementCompletedLesson(ctx, progressId) {
        assertSchoolContext(ctx);
        const prg = this.progressRecords.get(progressId);
        if (!prg || prg.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('DrivingProgress not found in school');
        }
        this.progressRecords.set(progressId, {
            ...prg,
            completedPracticalLessons: prg.completedPracticalLessons + 1,
            updatedAtUtc: new Date().toISOString(),
        });
        return this.recomputeReadiness(ctx, progressId);
    }
    async recomputeReadiness(ctx, progressId) {
        const prg = this.progressRecords.get(progressId);
        const latestAssessment = await this.internalAssessments.getLatestInternalAssessment({
            schoolId: ctx.schoolId,
            studentId: prg.studentId,
            enrollmentId: prg.enrollmentId,
        });
        const latestBySkill = this.getLatestSkillLevels(ctx.schoolId, prg.id);
        const weakCount = latestBySkill.filter((s) => PROFICIENCY_RANK[s.proficiencyLevel] < PROFICIENCY_RANK[SkillProficiencyLevel.COMPETENT]).length;
        let nextStatus = ReadinessStatus.IN_PROGRESS;
        if (prg.completedPracticalLessons === 0 && latestBySkill.length === 0) {
            nextStatus = ReadinessStatus.NOT_STARTED;
        }
        else if (weakCount > 0) {
            nextStatus = ReadinessStatus.REQUIRES_PRACTICE;
        }
        else if (prg.completedPracticalLessons >= prg.totalPlannedLessons &&
            latestBySkill.length > 0) {
            nextStatus = ReadinessStatus.READY_FOR_REVIEW;
        }
        else if (latestBySkill.length > 0) {
            nextStatus = ReadinessStatus.REVIEW_RECOMMENDED;
        }
        const updated = {
            ...prg,
            readinessStatus: nextStatus,
            latestInternalAssessment: latestAssessment,
            updatedAtUtc: new Date().toISOString(),
        };
        this.progressRecords.set(progressId, updated);
        if (nextStatus !== prg.readinessStatus) {
            await this.outbox.enqueueInTransaction(null, {
                eventType: 'READINESS_STATUS_CHANGED',
                schemaVersion: 1,
                schoolId: ctx.schoolId,
                branchId: prg.branchId,
                correlationId: ctx.correlationId,
                idempotencyKey: `rd-${progressId}-${nextStatus}-${updated.updatedAtUtc}`,
                priority: PriorityClass.NORMAL,
                producer: 'driving-progress-service',
                payload: {
                    schoolId: ctx.schoolId,
                    progressId,
                    readinessStatus: nextStatus,
                },
            });
        }
        return updated;
    }
    getLatestSkillLevels(schoolId, progressId) {
        const map = new Map();
        for (const a of this.assessments) {
            if (a.schoolId === schoolId && a.progressId === progressId) {
                map.set(a.skillId, a);
            }
        }
        return [...map.values()];
    }
    /**
     * Instructor Quick-Glance View: accessible to primary OR covering/substitute instructors.
     */
    async getInstructorQuickGlance(ctx, progressId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_VIEW_DRIVING_PROGRESS');
        const prg = this.progressRecords.get(progressId);
        if (!prg || prg.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('DrivingProgress not found in school');
        }
        const latest = this.getLatestSkillLevels(ctx.schoolId, prg.id);
        const weakSkills = latest
            .filter((a) => PROFICIENCY_RANK[a.proficiencyLevel] <
            PROFICIENCY_RANK[SkillProficiencyLevel.COMPETENT])
            .map((a) => {
            const vers = this.skillVersions.get(a.skillId) ?? [];
            return vers[vers.length - 1]?.skillName ?? a.skillId;
        });
        return {
            progress: prg,
            weakSkills,
            recentAssessments: this.assessments.filter((a) => a.schoolId === ctx.schoolId && a.progressId === prg.id),
            visibleFeedback: this.feedbacks.filter((f) => f.schoolId === ctx.schoolId && f.progressId === prg.id),
        };
    }
    /**
     * Guardian Progress Dashboard: strictly gated by Phase 6 link + VIEW_TRAINING/progress flag,
     * and strictly excludes INTERNAL_STAFF notes.
     */
    async getGuardianProgressView(ctx, progressId) {
        assertSchoolContext(ctx);
        const prg = this.progressRecords.get(progressId);
        if (!prg || prg.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('DrivingProgress not found in school');
        }
        const links = await this.guardianLinks.getLinkedStudents({
            schoolId: ctx.schoolId,
            guardianUserId: ctx.actor.userId,
            requiredFlag: GuardianLinkFlag.VIEW_TRAINING,
        });
        if (!links.some((l) => l.studentId === prg.studentId && l.enabled)) {
            throw new ForbiddenError('Guardian is not authorized to view this learner progress');
        }
        const latest = this.getLatestSkillLevels(ctx.schoolId, prg.id);
        const skillName = (id) => {
            const vers = this.skillVersions.get(id) ?? [];
            return vers[vers.length - 1]?.skillName ?? id;
        };
        const weakSkills = latest
            .filter((a) => PROFICIENCY_RANK[a.proficiencyLevel] <
            PROFICIENCY_RANK[SkillProficiencyLevel.COMPETENT])
            .map((a) => skillName(a.skillId));
        const strongSkills = latest
            .filter((a) => PROFICIENCY_RANK[a.proficiencyLevel] >=
            PROFICIENCY_RANK[SkillProficiencyLevel.COMPETENT])
            .map((a) => skillName(a.skillId));
        return {
            progress: prg,
            weakSkills,
            strongSkills,
            guardianFeedback: this.feedbacks.filter((f) => f.schoolId === ctx.schoolId &&
                f.progressId === prg.id &&
                f.visibility === FeedbackVisibility.GUARDIAN),
        };
    }
}
//# sourceMappingURL=driving-progress.service.js.map