import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, DocumentVerificationStatus, ExistingLicenceStatus, FakeAssignmentLookupAdapter, GuardianLinkFlag, InstructorGenderPreference, MembershipKind, SchoolRole, SystemRoleKey, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, ExponentialRateLimiter, FederatedSearchService, IdempotencyService, InMemoryAuditLogService, PrivateFileStorageService, RolesService, SessionService, StudentProfileService, StudentSearchProvider, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE6_UI_PAGES } from '@driveflow/web';
describe('Phase 6: Student Profiles, Guardians, Consent, Documents & Search', () => {
    it('Creates students with shared-phone warnings, links guardians with consent/flags, verifies documents, and searches via FederatedSearchService', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), new IdempotencyService(), audit);
        const sessions = new SessionService('jwt-sec-6', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
        platformStore.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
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
        // Late-bind guardian lookup port to StudentProfileService
        let studentSvc;
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), {
            getLinkedStudents: (p) => studentSvc.getLinkedStudents(p),
        }, audit);
        const fileStorage = new PrivateFileStorageService(audit, 'sec-6');
        studentSvc = new StudentProfileService(authz, fileStorage, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        const s1 = await studentSvc.createStudent(adminCtx, {
            preferredBranchId: branch1,
            fullName: 'Arjun Menon',
            phone: '+919876500001',
            existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
            preferredInstructorGender: InstructorGenderPreference.ANY,
        });
        const s2 = await studentSvc.createStudent(adminCtx, {
            preferredBranchId: branch1,
            fullName: 'Meera Menon',
            phone: '+919876500001',
        });
        assert.ok(s2.sharedPhoneWarningStudentIds.includes(s1.id));
        // Guardian link with minor consent
        const { link } = await studentSvc.linkGuardian(adminCtx, {
            studentId: s1.id,
            guardianUserId: 'guard-user-1',
            fullName: 'Ramesh Menon',
            phone: '+919876500002',
            relationshipLabel: 'Father',
            flags: [GuardianLinkFlag.VIEW_TRAINING, GuardianLinkFlag.VIEW_FINANCIALS],
            recordMinorConsent: true,
        });
        assert.ok(link.consentRecordedAt);
        const linked = await studentSvc.getLinkedStudents({
            schoolId: fixtures.schools.schoolA.id,
            guardianUserId: 'guard-user-1',
            requiredFlag: GuardianLinkFlag.VIEW_TRAINING,
        });
        assert.equal(linked.length, 1);
        assert.equal(linked[0].studentId, s1.id);
        // Document upload & verification
        const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
        const doc = await studentSvc.uploadStudentDocument(adminCtx, {
            studentId: s1.id,
            documentType: 'ID_PROOF',
            originalFilename: 'id.pdf',
            declaredContentType: 'application/pdf',
            content: pdfBytes,
        });
        const verified = await studentSvc.verifyDocument(adminCtx, doc.id, 'VERIFIED');
        assert.equal(verified.verificationStatus, DocumentVerificationStatus.VERIFIED);
        // Federated search
        const search = new FederatedSearchService(authz, new ExponentialRateLimiter(20, 1000, 10_000));
        search.registerProvider(new StudentSearchProvider(studentSvc));
        const searchRes = await search.search(adminCtx, { query: 'Arjun' });
        assert.equal(searchRes.total, 1);
        assert.equal(searchRes.items[0].maskedIdentifier, '***0001');
        assert.equal(PHASE6_UI_PAGES.length, 4);
    });
});
//# sourceMappingURL=students-guardians-documents.test.js.map