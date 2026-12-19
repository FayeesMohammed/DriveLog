import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, ExistingLicenceStatus, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, FakeInvoiceRequestAdapter, FakeNotificationDeliveryAdapter, FakeStudentProfileAdapter, FakeTrialBookingAdapter, FeeComponentType, FollowUpChannel, InstructorGenderPreference, MembershipKind, ProductType, SchoolRole, SignatureSignerRole, SystemRoleKey, TransmissionType, TrialOutcome, } from '@driveflow/contracts';
import { AdmissionError, AdmissionService, AuthorizationService, CourseCatalogService, createInMemoryPhase2Store, createInMemoryPlatformStore, EnquiryError, EnquiryService, EventSchemaRegistry, ExponentialRateLimiter, IdempotencyService, InMemoryAuditLogService, PrivateFileStorageService, RateLimitError, RolesService, SchedulerService, SchoolSettingsService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { createInitialSignaturePadState, isSignatureReadyToSubmit, PHASE5_UI_PAGES, } from '@driveflow/web';
describe('Phase 5: Enquiries, Public Intake, Follow-ups, Trials, Mobile Signatures & Admissions', () => {
    function setup() {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const registry = new EventSchemaRegistry();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(registry, idempotency, audit);
        const sessions = new SessionService('jwt-sec-5', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const catalog = new CourseCatalogService(platformStore, authz, settings, idempotency, audit, outbox);
        const fileStorage = new PrivateFileStorageService(audit, 'sig-secret');
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-5');
        const studentPort = new FakeStudentProfileAdapter();
        const trialPort = new FakeTrialBookingAdapter();
        const invoicePort = new FakeInvoiceRequestAdapter();
        const enquirySvc = new EnquiryService(platformStore, authz, settings, trialPort, scheduler, new ExponentialRateLimiter(2, 1000, 10_000), audit, outbox);
        const admissionSvc = new AdmissionService(authz, enquirySvc, catalog, fileStorage, studentPort, invoicePort, idempotency, audit, outbox);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
        platformStore.schools.set(fixtures.schools.schoolB.id, fixtures.schools.schoolB);
        platformStore.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
        platformStore.branches.set(fixtures.branches.schoolBBranch1.id, fixtures.branches.schoolBBranch1);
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
        return {
            fixtures,
            settings,
            catalog,
            enquirySvc,
            admissionSvc,
            studentPort,
            trialPort,
            invoicePort,
        };
    }
    it('Public intake enforces honeypot spam check, rate limits, and creates school-scoped enquiry', async () => {
        const { enquirySvc, fixtures } = setup();
        const branch1 = fixtures.branches.schoolABranch1.id;
        // Honeypot triggers rejection
        await assert.rejects(() => enquirySvc.submitPublicIntake({
            schoolCode: fixtures.schools.schoolA.code,
            branchId: branch1,
            clientIp: '10.0.0.1',
            honeypot: 'http://spam.bot',
            correlationId: 'pub-1',
            input: { fullName: 'Spammer', phone: '+15551234567' },
        }), EnquiryError);
        // Valid submissions up to limit (2 free + 1st failure sets backoff)
        const r1 = await enquirySvc.submitPublicIntake({
            schoolCode: fixtures.schools.schoolA.code,
            branchId: branch1,
            clientIp: '10.0.0.2',
            correlationId: 'pub-2',
            input: {
                fullName: 'Asha Menon',
                phone: '+919876543210',
                existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
                preferredPickupLocation: 'Metro Station Gate 2',
                preferredInstructorGender: InstructorGenderPreference.WOMAN,
            },
        });
        assert.ok(r1.enquiryId);
        await enquirySvc.submitPublicIntake({
            schoolCode: fixtures.schools.schoolA.code,
            branchId: branch1,
            clientIp: '10.0.0.2',
            correlationId: 'pub-3',
            input: { fullName: 'Second', phone: '+919876543211' },
        });
        await enquirySvc.submitPublicIntake({
            schoolCode: fixtures.schools.schoolA.code,
            branchId: branch1,
            clientIp: '10.0.0.2',
            correlationId: 'pub-4',
            input: { fullName: 'Third', phone: '+919876543212' },
        });
        await assert.rejects(() => enquirySvc.submitPublicIntake({
            schoolCode: fixtures.schools.schoolA.code,
            branchId: branch1,
            clientIp: '10.0.0.2',
            correlationId: 'pub-5',
            input: { fullName: 'Fourth', phone: '+919876543213' },
        }), RateLimitError);
    });
    it('Zero re-entry conversion from Enquiry -> Trial -> Signature-gated Admission -> Enrollment & Standalone Purchase', async () => {
        const { fixtures, settings, catalog, enquirySvc, admissionSvc, studentPort, trialPort, invoicePort, } = setup();
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        await settings.updateSchoolSettings(adminCtx, {
            defaultTrialLessonFee: 300,
            defaultCurrency: 'INR',
        });
        // Publish Course Package and Refresher Product
        const course = await catalog.createProduct(adminCtx, {
            productType: ProductType.COURSE_PACKAGE,
            name: 'LMV Full Course',
            code: 'LMV-FULL',
            description: 'Full course',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            entitlementTemplate: {
                practicalLessonCount: 20,
                practicalLessonDurationMinutes: 45,
                simulatorSessionCount: 2,
                simulatorDurationMinutes: 30,
                theoryClassCount: 4,
                includesTheoryAccess: true,
                validityDays: 180,
            },
        });
        await catalog.publishProduct(adminCtx, course.id);
        await catalog.publishPricingVersion(adminCtx, {
            productId: course.id,
            effectiveFrom: '2026-01-01T00:00:00.000Z',
            currency: 'INR',
            feeComponents: [
                {
                    name: 'Tuition',
                    description: 'Course tuition',
                    componentType: FeeComponentType.TUITION,
                    amount: '10000.00',
                    currency: 'INR',
                    taxClassificationCode: 'SAC_999293',
                    isGovernmentFee: false,
                    dueBeforeTest: false,
                    isOptional: false,
                    isIncludedInBase: true,
                },
            ],
        });
        const refresher = await catalog.createProduct(adminCtx, {
            productType: ProductType.REFRESHER,
            name: 'Refresher 1hr',
            code: 'REF-1',
            description: 'Refresher',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            requiresLicenceTrack: false,
            entitlementTemplate: {
                practicalLessonCount: 1,
                practicalLessonDurationMinutes: 60,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 30,
            },
        });
        await catalog.publishProduct(adminCtx, refresher.id);
        await catalog.publishPricingVersion(adminCtx, {
            productId: refresher.id,
            effectiveFrom: '2026-01-01T00:00:00.000Z',
            currency: 'INR',
            feeComponents: [
                {
                    name: 'Refresher Fee',
                    description: '1hr',
                    componentType: FeeComponentType.TUITION,
                    amount: '600.00',
                    currency: 'INR',
                    taxClassificationCode: 'SAC_999293',
                    isGovernmentFee: false,
                    dueBeforeTest: false,
                    isOptional: false,
                    isIncludedInBase: true,
                },
            ],
        });
        // Staff creates enquiry with Scene 1 fields
        const enq = await enquirySvc.createEnquiry(adminCtx, {
            preferredBranchId: branch1,
            source: 'WALK_IN',
            fullName: 'Priya Nair',
            phone: '+919847012345',
            preferredTransmission: TransmissionType.AUTOMATIC,
            existingLicenceStatus: ExistingLicenceStatus.HAS_LL,
            existingLicenceNumber: 'KL01-LL-2026-009',
            existingLicenceExpiryDate: '2026-08-01',
            preferredPickupLocation: 'Infopark Phase 1',
            preferredInstructorGender: InstructorGenderPreference.WOMAN,
            preferredTimeWindow: '07:00-08:30',
        });
        // Duplicate phone warning without auto-merge
        const dup = await enquirySvc.createEnquiry(adminCtx, {
            preferredBranchId: branch1,
            source: 'PHONE',
            fullName: 'Priya Brother',
            phone: '+919847012345',
        });
        assert.ok(dup.duplicateWarningEnquiryIds.includes(enq.id));
        // Schedule follow-up & request trial
        await enquirySvc.scheduleFollowUp(adminCtx, {
            enquiryId: enq.id,
            scheduledAtUtc: '2026-02-01T10:00:00.000Z',
            channel: FollowUpChannel.WHATSAPP,
            assignedStaffId: 'staff-1',
        });
        const trial = await enquirySvc.requestTrialLesson(adminCtx, { enquiryId: enq.id });
        assert.equal(trial.trialFeeSnapshot.feeAmount, '300.00');
        assert.equal(trialPort.requestedTrials.length, 1);
        // Trial outcome gated on Phase 10 confirmation
        await assert.rejects(() => enquirySvc.recordTrialOutcome(adminCtx, {
            trialRequestId: trial.id,
            outcome: TrialOutcome.READY_FOR_ADMISSION,
            phase10ExecutionConfirmed: false,
        }), EnquiryError);
        await enquirySvc.recordTrialOutcome(adminCtx, {
            trialRequestId: trial.id,
            outcome: TrialOutcome.READY_FOR_ADMISSION,
            phase10ExecutionConfirmed: true,
        });
        // Convert to AdmissionApplication (zero re-entry)
        const app = await admissionSvc.createFromEnquiry(adminCtx, {
            enquiryId: enq.id,
            targetProductId: course.id,
            targetProductType: ProductType.COURSE_PACKAGE,
            requiredDocumentTypes: ['EXISTING_LL'],
        });
        assert.equal(app.existingLicenceStatus, ExistingLicenceStatus.HAS_LL);
        assert.equal(app.preferredPickupLocation, 'Infopark Phase 1');
        assert.equal(app.preferredInstructorGender, InstructorGenderPreference.WOMAN);
        // Cannot approve before document & signature
        await assert.rejects(() => admissionSvc.approveAndEnroll(adminCtx, {
            idempotencyKey: 'enroll-1',
            admissionApplicationId: app.id,
        }), AdmissionError);
        await admissionSvc.attachVerifiedDocument(adminCtx, app.id, 'EXISTING_LL', 'doc-ref-1');
        // Mobile touch signature pad UI check + capture
        const pad = createInitialSignaturePadState('v1.0');
        assert.equal(isSignatureReadyToSubmit(pad), false);
        assert.equal(PHASE5_UI_PAGES.length, 5);
        const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        await admissionSvc.captureSignature(adminCtx, {
            idempotencyKey: 'sig-1',
            admissionApplicationId: app.id,
            termsVersion: 'v1.0',
            signerName: 'Priya Nair',
            signerRole: SignatureSignerRole.STUDENT,
            signatureMethod: 'TOUCH_PAD',
            signaturePngBytes: pngHeader,
        });
        // Approve & Enroll (idempotent on retry)
        const res1 = await admissionSvc.approveAndEnroll(adminCtx, {
            idempotencyKey: 'enroll-1',
            admissionApplicationId: app.id,
        });
        const res2 = await admissionSvc.approveAndEnroll(adminCtx, {
            idempotencyKey: 'enroll-1',
            admissionApplicationId: app.id,
        });
        assert.equal(res1.enrollment.id, res2.enrollment.id);
        assert.equal(studentPort.createdStudents.length, 1);
        assert.equal(studentPort.createdStudents[0].existingLicenceStatus, ExistingLicenceStatus.HAS_LL);
        assert.equal(invoicePort.requestedInvoices.length, 1);
        // Standalone Refresher Purchase (never forces Enrollment)
        const purchase = await admissionSvc.createStandalonePurchase(adminCtx, {
            idempotencyKey: 'pur-ref-1',
            branchId: branch1,
            productId: refresher.id,
            productType: ProductType.REFRESHER,
            fullName: 'Vikram Rao',
            phone: '+919998887776',
        });
        assert.equal(purchase.productType, ProductType.REFRESHER);
        assert.equal(invoicePort.requestedInvoices.length, 2);
    });
});
//# sourceMappingURL=enquiries-trials-admissions.test.js.map