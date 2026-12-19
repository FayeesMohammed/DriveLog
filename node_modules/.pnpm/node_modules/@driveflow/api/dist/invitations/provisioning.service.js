import crypto from 'node:crypto';
import { AccountStatus, AuditAction, BranchRestrictionMode, MembershipKind, ProfileType, SchoolRole, StudentAccountProvisioningMode, } from '@driveflow/contracts';
import { normalizePhoneE164 } from '../otp/otp.service.js';
export class ProvisioningService {
    store;
    passwordService;
    idempotency;
    invitationDelivery;
    auditLog;
    constructor(store, passwordService, idempotency, invitationDelivery, auditLog) {
        this.store = store;
        this.passwordService = passwordService;
        this.idempotency = idempotency;
        this.invitationDelivery = invitationDelivery;
        this.auditLog = auditLog;
    }
    async inviteStaff(ctx, params) {
        const nowMs = params.nowMs ?? Date.now();
        const ttlMs = (params.expiryDays ?? 7) * 24 * 3600 * 1000;
        // Re-invitation voids previous open invitations for same identifier & school
        for (const inv of this.store.invitations.values()) {
            if (inv.schoolId === ctx.schoolId &&
                inv.identifier.toLowerCase() === params.identifier.toLowerCase() &&
                !inv.acceptedAtMs &&
                !inv.voidedAtMs) {
                inv.voidedAtMs = nowMs;
            }
        }
        const rawToken = crypto.randomBytes(32).toString('base64url');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        const invitationId = `inv_${crypto.randomUUID()}`;
        const inv = {
            id: invitationId,
            schoolId: ctx.schoolId,
            identifier: params.identifier,
            tokenHash,
            roleIds: [...params.roleIds],
            allBranches: params.allBranches,
            branchIds: [...params.branchIds],
            expiresAtMs: nowMs + ttlMs,
            acceptedAtMs: null,
            voidedAtMs: null,
        };
        this.store.invitations.set(invitationId, inv);
        if (this.invitationDelivery) {
            await this.invitationDelivery.sendInvitation({
                schoolId: ctx.schoolId,
                recipientIdentifier: params.identifier,
                invitationToken: rawToken,
                roleSummary: params.roleIds.join(','),
                correlationId: ctx.correlationId,
            });
        }
        await this.auditLog.record({
            ctx,
            action: AuditAction.INVITATION_CREATED,
            entityType: 'Invitation',
            entityId: invitationId,
        });
        return { invitationId, rawToken };
    }
    async acceptStaffInvitation(ctx, params) {
        const nowMs = params.nowMs ?? Date.now();
        const tokenHash = crypto.createHash('sha256').update(params.rawToken).digest('hex');
        const inv = [...this.store.invitations.values()].find((i) => i.tokenHash === tokenHash);
        if (!inv || inv.acceptedAtMs || inv.voidedAtMs || nowMs > inv.expiresAtMs) {
            throw new Error('Invalid, voided, or expired invitation');
        }
        const isEmail = inv.identifier.includes('@');
        const userId = `usr_${crypto.randomUUID()}`;
        const membershipId = `mem_${crypto.randomUUID()}`;
        this.store.users.set(userId, {
            id: userId,
            email: isEmail ? inv.identifier.toLowerCase() : null,
            phoneE164: isEmail ? null : normalizePhoneE164(inv.identifier),
            fullName: params.fullName,
            passwordHash: this.passwordService.hashPassword(params.password),
            status: AccountStatus.ACTIVE,
            mustChangePassword: false,
            createdAt: new Date(nowMs).toISOString(),
        });
        this.store.memberships.set(membershipId, {
            id: membershipId,
            userId,
            schoolId: inv.schoolId,
            kind: MembershipKind.STAFF,
            role: SchoolRole.STAFF,
            status: AccountStatus.ACTIVE,
            allBranches: inv.allBranches,
            assignedBranchIds: [...inv.branchIds],
        });
        for (const roleId of inv.roleIds) {
            this.store.userRoles.push({
                membershipId,
                schoolId: inv.schoolId,
                roleId,
                branchRestrictionMode: inv.allBranches
                    ? BranchRestrictionMode.ALL_BRANCHES
                    : BranchRestrictionMode.SELECTED,
            });
        }
        inv.acceptedAtMs = nowMs;
        await this.auditLog.record({
            ctx,
            action: AuditAction.INVITATION_ACCEPTED,
            entityType: 'Invitation',
            entityId: inv.id,
            afterMetadata: { userId, membershipId },
        });
        return { userId, membershipId };
    }
    /**
     * Handles Phase 6 `student.created` event idempotently.
     * Shared phone numbers never create a second login.
     */
    async handleStudentCreatedEvent(params) {
        const res = await this.idempotency.executeIdempotent({
            schoolId: params.ctx.schoolId,
            operation: 'provision.student.created',
            key: params.idempotencyKey,
            payload: { studentId: params.studentId, phone: params.phone, email: params.email },
            handler: async () => {
                if (!params.phone && !params.email) {
                    return { provisioned: false, userId: null };
                }
                const phoneE164 = params.phone ? normalizePhoneE164(params.phone) : null;
                const emailLower = params.email ? params.email.toLowerCase() : null;
                let user = [...this.store.users.values()].find((u) => (phoneE164 && u.phoneE164 === phoneE164) || (emailLower && u.email === emailLower));
                if (!user) {
                    const userId = `usr_${crypto.randomUUID()}`;
                    user = {
                        id: userId,
                        email: emailLower,
                        phoneE164,
                        fullName: params.fullName,
                        passwordHash: null,
                        status: AccountStatus.PROVISIONED,
                        mustChangePassword: false,
                        createdAt: new Date().toISOString(),
                    };
                    this.store.users.set(userId, user);
                }
                let membership = [...this.store.memberships.values()].find((m) => m.userId === user.id && m.schoolId === params.ctx.schoolId);
                if (!membership) {
                    membership = {
                        id: `mem_${crypto.randomUUID()}`,
                        userId: user.id,
                        schoolId: params.ctx.schoolId,
                        kind: MembershipKind.STUDENT,
                        role: SchoolRole.STUDENT,
                        status: AccountStatus.PROVISIONED,
                        allBranches: true,
                        assignedBranchIds: [],
                    };
                    this.store.memberships.set(membership.id, membership);
                }
                const existsLink = this.store.profileLinks.some((l) => l.schoolId === params.ctx.schoolId &&
                    l.profileType === ProfileType.STUDENT &&
                    l.profileId === params.studentId);
                if (!existsLink) {
                    this.store.profileLinks.push({
                        userId: user.id,
                        schoolId: params.ctx.schoolId,
                        profileType: ProfileType.STUDENT,
                        profileId: params.studentId,
                    });
                }
                return { provisioned: true, userId: user.id };
            },
        });
        return res.response;
    }
    /**
     * Handles Phase 6 `enrollment.created` event idempotently.
     * Under ON_ENROLLMENT policy, sends exactly one invitation.
     */
    async handleEnrollmentCreatedEvent(params) {
        const res = await this.idempotency.executeIdempotent({
            schoolId: params.ctx.schoolId,
            operation: 'provision.enrollment.created',
            key: params.idempotencyKey,
            payload: { studentId: params.studentId },
            handler: async () => {
                const policy = this.store.securityPolicies.get(params.ctx.schoolId);
                const mode = policy?.studentAccountProvisioning ?? StudentAccountProvisioningMode.ON_ENROLLMENT;
                if (mode !== StudentAccountProvisioningMode.ON_ENROLLMENT) {
                    return { invited: false };
                }
                const link = this.store.profileLinks.find((l) => l.schoolId === params.ctx.schoolId &&
                    l.profileType === ProfileType.STUDENT &&
                    l.profileId === params.studentId);
                if (!link)
                    return { invited: false };
                const user = this.store.users.get(link.userId);
                if (!user || (!user.phoneE164 && !user.email)) {
                    return { invited: false };
                }
                if (this.invitationDelivery) {
                    await this.invitationDelivery.sendInvitation({
                        schoolId: params.ctx.schoolId,
                        recipientIdentifier: (user.phoneE164 ?? user.email),
                        invitationToken: `enroll-otp-${user.id}`,
                        roleSummary: 'STUDENT',
                        correlationId: params.ctx.correlationId,
                    });
                }
                user.status = AccountStatus.INVITED;
                return { invited: true };
            },
        });
        return res.response;
    }
}
//# sourceMappingURL=provisioning.service.js.map