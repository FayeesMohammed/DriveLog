import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, createMultiSchoolTestFixtures, FakeInvitationDeliveryAdapter, FakeOtpDeliveryAdapter, OtpPurpose, PlatformRole, StudentAccountProvisioningMode, } from '@driveflow/contracts';
import { assertOtpStartupSafety, createInMemoryPhase2Store, EventSchemaRegistry, ExponentialRateLimiter, generateTotpCode, IdempotencyService, InMemoryAuditLogService, MfaService, OtpError, OtpService, PasswordPolicyError, PasswordRecoveryService, PasswordService, ProvisioningService, RateLimitError, SessionAuthError, SessionService, TenantAuthorizationError, TransactionalOutboxService, TwoPersonExceptionalAccessService, } from '@driveflow/api';
describe('Phase 2: Authentication, OTP, MFA, Sessions, Recovery, Provisioning & Exceptional Access', () => {
    it('18.7 Password policy, hashing, legacy rehash upgrade, and reset revokes sessions', async () => {
        const store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const pw = new PasswordService();
        const sessions = new SessionService('jwt-secret-1', audit);
        const recovery = new PasswordRecoveryService(store, pw, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        assert.throws(() => pw.hashPassword('short'), PasswordPolicyError);
        assert.throws(() => pw.hashPassword('password123'), PasswordPolicyError);
        const hash = pw.hashPassword('CorrectHorseBattery99');
        assert.equal(pw.verifyPassword('CorrectHorseBattery99', hash).valid, true);
        assert.equal(pw.verifyPassword('CorrectHorseBattery99', hash).needsRehash, false);
        store.users.set('u1', {
            id: 'u1',
            email: 'u1@example.com',
            phoneE164: null,
            fullName: 'User One',
            passwordHash: hash,
            status: AccountStatus.ACTIVE,
            mustChangePassword: false,
            createdAt: new Date().toISOString(),
        });
        const ses = await sessions.createSession(fixtures.contexts.schoolAAdmin, {
            userId: 'u1',
            membershipId: 'm1',
            schoolId: fixtures.schools.schoolA.id,
            isPlatform: false,
        });
        // Uniform response for unknown vs known identifier
        const unknownRes = await recovery.requestReset(fixtures.contexts.schoolAAdmin, 'nobody@example.com');
        assert.equal(unknownRes.accepted, true);
        assert.equal(unknownRes.issuedTokenForDevTest, undefined);
        const knownRes = await recovery.requestReset(fixtures.contexts.schoolAAdmin, 'u1@example.com');
        assert.equal(knownRes.accepted, true);
        assert.ok(knownRes.issuedTokenForDevTest);
        // Cannot reuse current password
        await assert.rejects(() => recovery.completeReset(fixtures.contexts.schoolAAdmin, knownRes.issuedTokenForDevTest, 'CorrectHorseBattery99'), PasswordPolicyError);
        await recovery.completeReset(fixtures.contexts.schoolAAdmin, knownRes.issuedTokenForDevTest, 'NewSecurePassword88');
        // Token is single-use
        await assert.rejects(() => recovery.completeReset(fixtures.contexts.schoolAAdmin, knownRes.issuedTokenForDevTest, 'AnotherPassword77'));
        // Session revoked
        assert.throws(() => sessions.verifyAccessToken(ses.accessToken, 'school'), SessionAuthError);
    });
    it('18.7 Sessions: platform/school audience separation, refresh reuse detection, and immediate securityVersion revocation', async () => {
        const audit = new InMemoryAuditLogService();
        const sessions = new SessionService('jwt-secret-2', audit);
        const fixtures = createMultiSchoolTestFixtures();
        const platSes = await sessions.createSession(fixtures.platformAdmin.context, {
            userId: 'pa-1',
            membershipId: null,
            schoolId: null,
            isPlatform: true,
        });
        // Platform token rejected on school routes and vice versa
        assert.throws(() => sessions.verifyAccessToken(platSes.accessToken, 'school'), SessionAuthError);
        assert.equal(sessions.verifyAccessToken(platSes.accessToken, 'platform').sub, 'pa-1');
        const schoolSes = await sessions.createSession(fixtures.contexts.schoolAAdmin, {
            userId: 'u-school',
            membershipId: 'm-1',
            schoolId: fixtures.schools.schoolA.id,
            isPlatform: false,
        });
        assert.throws(() => sessions.verifyAccessToken(schoolSes.accessToken, 'platform'), SessionAuthError);
        // Refresh rotation + reuse detection
        const r1 = await sessions.rotateRefreshToken(fixtures.contexts.schoolAAdmin, schoolSes.sessionId, schoolSes.refreshToken);
        // Re-presenting old refresh token revokes entire family
        await assert.rejects(() => sessions.rotateRefreshToken(fixtures.contexts.schoolAAdmin, schoolSes.sessionId, schoolSes.refreshToken), SessionAuthError);
        assert.throws(() => sessions.verifyAccessToken(r1.accessToken, 'school'), SessionAuthError);
        // securityVersion bump invalidates on next request
        const s2 = await sessions.createSession(fixtures.contexts.schoolAAdmin, {
            userId: 'u-ver',
            membershipId: 'm-2',
            schoolId: fixtures.schools.schoolA.id,
            isPlatform: false,
        });
        sessions.bumpSecurityVersion('u-ver');
        assert.throws(() => sessions.verifyAccessToken(s2.accessToken, 'school'), SessionAuthError);
    });
    it('18.7 OTP: hashed storage, 5-attempt cap, purpose binding, cooldown, single-use, and production guard', async () => {
        assert.throws(() => assertOtpStartupSafety({
            hmacSecret: 'sec',
            nodeEnv: 'production',
            allowTestOtpMode: true,
        }));
        const audit = new InMemoryAuditLogService();
        const delivery = new FakeOtpDeliveryAdapter();
        const otp = new OtpService({ hmacSecret: 'otp-secret', nodeEnv: 'test', allowTestOtpMode: true }, delivery, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const t0 = 1_700_000_000_000;
        await otp.issueChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550001111',
            purpose: OtpPurpose.LOGIN,
            nowMs: t0,
        });
        const sent = delivery.sentOtps[0];
        assert.ok(sent);
        assert.equal(sent.code.length, 6);
        // Resend cooldown (60s)
        await assert.rejects(() => otp.issueChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550001111',
            purpose: OtpPurpose.LOGIN,
            nowMs: t0 + 10_000,
        }), OtpError);
        // Wrong purpose rejected
        assert.equal(await otp.verifyChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550001111',
            purpose: OtpPurpose.RECOVERY,
            code: sent.code,
            nowMs: t0 + 5_000,
        }), false);
        // Correct purpose succeeds once, then reuse rejected
        assert.equal(await otp.verifyChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550001111',
            purpose: OtpPurpose.LOGIN,
            code: sent.code,
            nowMs: t0 + 5_000,
        }), true);
        assert.equal(await otp.verifyChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550001111',
            purpose: OtpPurpose.LOGIN,
            code: sent.code,
            nowMs: t0 + 6_000,
        }), false);
        // 5-attempt cap voids challenge
        await otp.issueChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550002222',
            purpose: OtpPurpose.LOGIN,
            nowMs: t0,
        });
        const code2 = delivery.sentOtps[1].code;
        for (let i = 0; i < 5; i += 1) {
            await otp.verifyChallenge(fixtures.contexts.schoolAAdmin, {
                schoolId: fixtures.schools.schoolA.id,
                phone: '+15550002222',
                purpose: OtpPurpose.LOGIN,
                code: '000000',
                nowMs: t0 + 1_000,
            });
        }
        assert.equal(await otp.verifyChallenge(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            phone: '+15550002222',
            purpose: OtpPurpose.LOGIN,
            code: code2,
            nowMs: t0 + 2_000,
        }), false);
    });
    it('18.7 MFA & Rate Limiter: TOTP + recovery code + exponential backoff', async () => {
        const audit = new InMemoryAuditLogService();
        const mfa = new MfaService(audit);
        const fixtures = createMultiSchoolTestFixtures();
        const { secretBase32, recoveryCodes } = await mfa.enroll(fixtures.platformAdmin.context, 'pa-1');
        const now = 1_700_000_000_000;
        const totp = generateTotpCode(secretBase32, now);
        assert.equal(await mfa.verifyTotpOrRecovery(fixtures.platformAdmin.context, 'pa-1', totp, now), true);
        // Recovery code single-use
        assert.equal(await mfa.verifyTotpOrRecovery(fixtures.platformAdmin.context, 'pa-1', recoveryCodes[0], now), true);
        assert.equal(await mfa.verifyTotpOrRecovery(fixtures.platformAdmin.context, 'pa-1', recoveryCodes[0], now), false);
        const limiter = new ExponentialRateLimiter(2, 1000, 10_000);
        limiter.recordFailure('login:ip1', 0);
        limiter.recordFailure('login:ip1', 0);
        limiter.recordFailure('login:ip1', 0);
        assert.throws(() => limiter.assertAllowed('login:ip1', 500), RateLimitError);
    });
    it('18.8 & 18.9 Provisioning idempotency, shared-phone rule, and two-person exceptional access', async () => {
        const store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const pw = new PasswordService();
        const idemp = new IdempotencyService();
        const invDelivery = new FakeInvitationDeliveryAdapter();
        const prov = new ProvisioningService(store, pw, idemp, invDelivery, audit);
        const fixtures = createMultiSchoolTestFixtures();
        store.securityPolicies.set(fixtures.schools.schoolA.id, {
            schoolId: fixtures.schools.schoolA.id,
            requireMfaForSensitiveRoles: true,
            allowInstructorPhoneOtp: false,
            studentAccountProvisioning: StudentAccountProvisioningMode.ON_ENROLLMENT,
            sessionIdleMinutes: 60,
            sessionAbsoluteMinutes: 1440,
        });
        const p1 = await prov.handleStudentCreatedEvent({
            ctx: fixtures.contexts.schoolAAdmin,
            idempotencyKey: 'stu-evt-1',
            studentId: 'stu-1',
            fullName: 'Learner One',
            phone: '+15551112222',
        });
        const p2 = await prov.handleStudentCreatedEvent({
            ctx: fixtures.contexts.schoolAAdmin,
            idempotencyKey: 'stu-evt-1',
            studentId: 'stu-1',
            fullName: 'Learner One',
            phone: '+15551112222',
        });
        assert.equal(p1.userId, p2.userId);
        assert.equal(store.users.size, 1);
        await prov.handleEnrollmentCreatedEvent({
            ctx: fixtures.contexts.schoolAAdmin,
            idempotencyKey: 'enr-evt-1',
            studentId: 'stu-1',
        });
        assert.equal(invDelivery.sentInvitations.length, 1);
        // Two-person exceptional access
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idemp, audit);
        const eag = new TwoPersonExceptionalAccessService(store, outbox, audit);
        const grant = await eag.requestGrant(fixtures.platformAdmin.context, {
            schoolId: fixtures.schools.schoolA.id,
            reason: 'Emergency data audit',
            dataClasses: ['AUDIT_LOGS'],
            durationHours: 4,
        });
        // Self-approval blocked
        await assert.rejects(() => eag.approveGrant(fixtures.platformAdmin.context, grant.id), TenantAuthorizationError);
        const secondAdminCtx = {
            ...fixtures.platformAdmin.context,
            actor: { userId: 'platform-admin-2', isSystem: false, platformRole: PlatformRole.PLATFORM_SUPER_ADMIN },
        };
        const approved = await eag.approveGrant(secondAdminCtx, grant.id);
        assert.equal(approved.status, 'ACTIVE');
        assert.equal(eag.hasActiveAccess(fixtures.platformAdmin.userId, fixtures.schools.schoolA.id, 'AUDIT_LOGS'), true);
    });
});
//# sourceMappingURL=auth-otp-mfa-sessions.test.js.map