import crypto from 'node:crypto';
import { AuditAction, CommunicationChannel, EnquiryStatus, ExistingLicenceStatus, FollowUpStatus, InstructorGenderPreference, OperationSource, PriorityClass, TransmissionType, } from '@driveflow/contracts';
import { normalizePhoneE164 } from '../otp/otp.service.js';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class EnquiryError extends Error {
    constructor(message) {
        super(message);
        this.name = 'EnquiryError';
    }
}
export class EnquiryService {
    platformStore;
    authz;
    settings;
    trialBookingPort;
    scheduler;
    rateLimiter;
    auditLog;
    outbox;
    enquiries = new Map();
    followUps = new Map();
    trialRequests = new Map();
    constructor(platformStore, authz, settings, trialBookingPort, scheduler, rateLimiter, auditLog, outbox) {
        this.platformStore = platformStore;
        this.authz = authz;
        this.settings = settings;
        this.trialBookingPort = trialBookingPort;
        this.scheduler = scheduler;
        this.rateLimiter = rateLimiter;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    validateBranch(schoolId, branchId) {
        const b = this.platformStore.branches.get(branchId);
        if (!b || b.schoolId !== schoolId) {
            throw new TenantAuthorizationError(`Branch ${branchId} does not belong to school`);
        }
    }
    findDuplicateMatches(schoolId, phoneE164, email) {
        const matches = [];
        for (const e of this.enquiries.values()) {
            if (e.schoolId !== schoolId)
                continue;
            if (e.phoneE164 === phoneE164 ||
                (email && e.email && e.email.toLowerCase() === email.toLowerCase())) {
                matches.push(e.id);
            }
        }
        return matches;
    }
    /**
     * Unauthenticated public intake endpoint scoped by school code & branch ID.
     * Enforces honeypot spam check and IP rate limiting.
     */
    async submitPublicIntake(params) {
        if (params.honeypot && params.honeypot.trim().length > 0) {
            throw new EnquiryError('Spam submission rejected');
        }
        const rateKey = `public-intake:${params.clientIp}`;
        this.rateLimiter.assertAllowed(rateKey);
        this.rateLimiter.recordFailure(rateKey);
        const school = [...this.platformStore.schools.values()].find((s) => s.code.toUpperCase() === params.schoolCode.trim().toUpperCase());
        if (!school) {
            throw new TenantAuthorizationError('Invalid school slug');
        }
        this.validateBranch(school.id, params.branchId);
        const systemCtx = {
            schoolId: school.id,
            branchId: params.branchId,
            actor: { userId: 'public-intake', isSystem: true },
            effectivePermissions: [],
            source: OperationSource.API,
            correlationId: params.correlationId,
            isPlatformOperation: false,
            branchRequirement: 'MANDATORY',
        };
        const created = await this.createEnquiryInternal(systemCtx, {
            ...params.input,
            preferredBranchId: params.branchId,
            source: 'PUBLIC_WEB_FORM',
            assignedStaffId: null,
        });
        return { enquiryId: created.id, status: created.status };
    }
    async createEnquiry(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_CREATE_ENQUIRIES');
        return this.createEnquiryInternal(ctx, input);
    }
    async createEnquiryInternal(ctx, input) {
        this.validateBranch(ctx.schoolId, input.preferredBranchId);
        const phoneE164 = normalizePhoneE164(input.phone);
        const emailNorm = input.email ? input.email.trim().toLowerCase() : null;
        const duplicates = this.findDuplicateMatches(ctx.schoolId, phoneE164, emailNorm);
        const now = new Date().toISOString();
        const enquiryId = `enq_${crypto.randomUUID()}`;
        const enquiry = {
            id: enquiryId,
            schoolId: ctx.schoolId,
            preferredBranchId: input.preferredBranchId,
            source: input.source,
            fullName: input.fullName.trim(),
            phoneE164,
            email: emailNorm,
            dateOfBirth: input.dateOfBirth ?? null,
            interestedProductId: input.interestedProductId ?? null,
            licenceCategoryCode: input.licenceCategoryCode ?? null,
            preferredTransmission: input.preferredTransmission ?? TransmissionType.ANY,
            existingLicenceStatus: input.existingLicenceStatus ?? ExistingLicenceStatus.NONE,
            existingLicenceNumber: input.existingLicenceNumber ?? null,
            existingLicenceExpiryDate: input.existingLicenceExpiryDate ?? null,
            preferredPickupLocation: input.preferredPickupLocation ?? null,
            homeAddress: input.homeAddress ?? null,
            preferredInstructorGender: input.preferredInstructorGender ?? InstructorGenderPreference.ANY,
            preferredTimeWindow: input.preferredTimeWindow ?? null,
            preferredCommunicationChannel: input.preferredCommunicationChannel ?? CommunicationChannel.IN_APP,
            assignedStaffId: input.assignedStaffId ?? null,
            notes: input.notes ?? null,
            status: EnquiryStatus.NEW,
            duplicateWarningEnquiryIds: duplicates,
            statusHistory: [
                {
                    id: `esh_${crypto.randomUUID()}`,
                    fromStatus: null,
                    toStatus: EnquiryStatus.NEW,
                    changedBy: ctx.actor.userId,
                    changedAt: now,
                    note: 'Enquiry created',
                },
            ],
            createdAt: now,
            updatedAt: now,
        };
        this.enquiries.set(enquiryId, enquiry);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'ENQUIRY_CREATED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: input.preferredBranchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `enq-created-${enquiryId}`,
            priority: PriorityClass.NORMAL,
            producer: 'enquiry-service',
            payload: {
                schoolId: ctx.schoolId,
                branchId: input.preferredBranchId,
                enquiryId,
            },
        });
        return enquiry;
    }
    async assignEnquiry(ctx, enquiryId, assignedStaffId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_ASSIGN_ENQUIRIES');
        const enq = this.enquiries.get(enquiryId);
        if (!enq || enq.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Enquiry not found in school');
        }
        const updated = {
            ...enq,
            assignedStaffId,
            updatedAt: new Date().toISOString(),
        };
        this.enquiries.set(enquiryId, updated);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'ENQUIRY_ASSIGNED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `enq-assign-${enquiryId}-${assignedStaffId}`,
            priority: PriorityClass.NORMAL,
            producer: 'enquiry-service',
            payload: {
                schoolId: ctx.schoolId,
                enquiryId,
                assignedStaffId,
            },
        });
        return updated;
    }
    async transitionStatus(ctx, enquiryId, toStatus, note) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_EDIT_ENQUIRIES');
        const enq = this.enquiries.get(enquiryId);
        if (!enq || enq.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Enquiry not found in school');
        }
        const now = new Date().toISOString();
        const updated = {
            ...enq,
            status: toStatus,
            statusHistory: [
                ...enq.statusHistory,
                {
                    id: `esh_${crypto.randomUUID()}`,
                    fromStatus: enq.status,
                    toStatus,
                    changedBy: ctx.actor.userId,
                    changedAt: now,
                    note: note ?? null,
                },
            ],
            updatedAt: now,
        };
        this.enquiries.set(enquiryId, updated);
        return updated;
    }
    async scheduleFollowUp(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_FOLLOWUPS');
        const enq = this.enquiries.get(params.enquiryId);
        if (!enq || enq.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Enquiry not found in school');
        }
        const followUp = {
            id: `fup_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            enquiryId: enq.id,
            scheduledAtUtc: new Date(params.scheduledAtUtc).toISOString(),
            channel: params.channel,
            assignedStaffId: params.assignedStaffId,
            notes: params.notes ?? null,
            status: FollowUpStatus.PENDING,
            createdAt: new Date().toISOString(),
        };
        this.followUps.set(followUp.id, followUp);
        await this.scheduler.scheduleReminder(ctx, {
            reminderKey: `followup:${followUp.id}`,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            recipientRef: params.assignedStaffId,
            notificationType: 'FOLLOW_UP_REMINDER',
            fireAt: followUp.scheduledAtUtc,
            payloadRef: followUp.id,
        });
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'FOLLOW_UP_DUE',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `fup-${followUp.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'enquiry-service',
            payload: {
                schoolId: ctx.schoolId,
                followUpId: followUp.id,
                enquiryId: enq.id,
            },
        });
        return followUp;
    }
    async requestTrialLesson(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_TRIALS');
        const enq = this.enquiries.get(params.enquiryId);
        if (!enq || enq.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Enquiry not found in school');
        }
        const defaultFee = this.settings.resolveSetting(ctx.schoolId, 'defaultTrialLessonFee', enq.preferredBranchId).value;
        const currency = this.settings.resolveSetting(ctx.schoolId, 'defaultCurrency', enq.preferredBranchId).value;
        const isFree = Boolean(params.isFreeTrialOverride);
        const feeSnapshot = {
            feeAmount: isFree ? '0.00' : (defaultFee ?? 0).toFixed(2),
            currency: currency ?? 'USD',
            isFreeTrialOverride: isFree,
            overrideReason: params.overrideReason ?? null,
        };
        const { bookingId } = await this.trialBookingPort.requestTrialBooking(ctx, {
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            enquiryId: enq.id,
            fullName: enq.fullName,
            phoneE164: enq.phoneE164,
            preferredTransmission: enq.preferredTransmission,
            preferredInstructorGender: enq.preferredInstructorGender,
            preferredPickupLocation: enq.preferredPickupLocation,
            preferredTimeWindow: enq.preferredTimeWindow,
            trialFeeSnapshot: feeSnapshot,
        });
        const trial = {
            id: `trl_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            enquiryId: enq.id,
            bookingId,
            trialFeeSnapshot: feeSnapshot,
            outcome: null,
            executionConfirmedByPhase10: false,
            createdAt: new Date().toISOString(),
        };
        this.trialRequests.set(trial.id, trial);
        await this.transitionStatus(ctx, enq.id, EnquiryStatus.TRIAL_BOOKED, `Trial booking ${bookingId}`);
        return trial;
    }
    async recordTrialOutcome(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_TRIALS');
        const trial = this.trialRequests.get(params.trialRequestId);
        if (!trial || trial.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Trial request not found in school');
        }
        if (!params.phase10ExecutionConfirmed) {
            throw new EnquiryError('Trial outcome can only be recorded after Phase 10 confirms lesson execution');
        }
        const updated = {
            ...trial,
            outcome: params.outcome,
            executionConfirmedByPhase10: true,
        };
        this.trialRequests.set(trial.id, updated);
        await this.transitionStatus(ctx, trial.enquiryId, EnquiryStatus.TRIAL_COMPLETED, `Outcome: ${params.outcome}`);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'TRIAL_OUTCOME_RECORDED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: trial.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `trl-outcome-${trial.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'enquiry-service',
            payload: {
                schoolId: ctx.schoolId,
                trialRequestId: trial.id,
                outcome: params.outcome,
            },
        });
        await this.auditLog.record({
            ctx,
            action: AuditAction.PLATFORM_ACTION,
            entityType: 'TrialRequest',
            entityId: trial.id,
            afterMetadata: { outcome: params.outcome },
        });
        return updated;
    }
    getEnquiry(schoolId, enquiryId) {
        const e = this.enquiries.get(enquiryId);
        if (!e || e.schoolId !== schoolId)
            return null;
        return e;
    }
}
//# sourceMappingURL=enquiry.service.js.map