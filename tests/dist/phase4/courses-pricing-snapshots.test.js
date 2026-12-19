import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, FeeComponentType, MembershipKind, ProductType, SchoolRole, SystemRoleKey, TransmissionType, } from '@driveflow/contracts';
import { AuthorizationService, CourseCatalogService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, ForbiddenError, IdempotencyService, InMemoryAuditLogService, RolesService, SchoolSettingsService, SessionService, TenantAuthorizationError, TransactionalOutboxService, } from '@driveflow/api';
import { COURSE_BUILDER_SECTIONS, requiresEnrollmentRelationship, } from '@driveflow/web';
describe('Phase 4: Courses, Standalone/Refresher Products, Fee Components, Pathways & Immutable Pricing Snapshots', () => {
    function setup() {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const registry = new EventSchemaRegistry();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(registry, idempotency, audit);
        const sessions = new SessionService('jwt-sec-4', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const catalog = new CourseCatalogService(platformStore, authz, settings, idempotency, audit, outbox);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
        platformStore.schools.set(fixtures.schools.schoolB.id, fixtures.schools.schoolB);
        platformStore.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
        platformStore.branches.set(fixtures.branches.schoolABranch2.id, fixtures.branches.schoolABranch2);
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
        phase2Store.memberships.set('mem-a-inst', {
            id: 'mem-a-inst',
            userId: 'inst-no-course',
            schoolId: fixtures.schools.schoolA.id,
            kind: MembershipKind.STAFF,
            role: SchoolRole.INSTRUCTOR,
            status: AccountStatus.ACTIVE,
            allBranches: false,
            assignedBranchIds: [fixtures.branches.schoolABranch1.id],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-inst',
            schoolId: fixtures.schools.schoolA.id,
            roleId: presetsA.get(SystemRoleKey.INSTRUCTOR).id,
            branchRestrictionMode: BranchRestrictionMode.SELECTED,
        });
        return { catalog, settings, fixtures };
    }
    it('8.1 & 8.2 Course packages, refresher products (no enrollment), add-ons, and immutable PricingSnapshot flags', async () => {
        const { catalog, fixtures } = setup();
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        // 1. Course Package with licence track & dual control
        const lmvCourse = await catalog.createProduct(adminCtx, {
            productType: ProductType.COURSE_PACKAGE,
            name: 'LMV Complete Beginner',
            code: 'LMV-BEG',
            description: '20 practical + 4 simulator + licence assistance',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            requiresDualControl: true,
            applicableLicenceCategoryCode: 'LMV',
            requiresLicenceTrack: true,
            entitlementTemplate: {
                practicalLessonCount: 20,
                practicalLessonDurationMinutes: 45,
                simulatorSessionCount: 4,
                simulatorDurationMinutes: 30,
                theoryClassCount: 5,
                includesTheoryAccess: true,
                validityDays: 180,
            },
            capabilities: {
                includesHomePickup: false,
                includesLicenceAssistance: true,
                includesRtoTestBooking: true,
                includesTestDayVehicle: true,
            },
            extraPracticalLessonRate: '500.00',
        });
        await catalog.publishProduct(adminCtx, lmvCourse.id);
        // 2. Standalone Refresher product (no licence track, does NOT force enrollment)
        const refresher = await catalog.createProduct(adminCtx, {
            productType: ProductType.REFRESHER,
            name: 'Highway Confidence Refresher (1 hr)',
            code: 'REF-1H',
            description: 'For existing licence holders',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.AUTOMATIC,
            requiresDualControl: false,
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
        assert.equal(requiresEnrollmentRelationship(ProductType.COURSE_PACKAGE), true);
        assert.equal(requiresEnrollmentRelationship(ProductType.REFRESHER), false);
        // 3. Reusable Add-on
        const pickupAddon = await catalog.createAddon(adminCtx, {
            name: 'Home Pick-up Pack',
            code: 'ADD-PICKUP',
            feeComponent: {
                name: 'Home Pick-up Pack',
                description: 'Doorstep pickup for all sessions',
                componentType: FeeComponentType.PICKUP,
                amount: '1500.00',
                currency: 'INR',
                taxClassificationCode: 'SAC_999293',
                isGovernmentFee: false,
                dueBeforeTest: false,
                isOptional: true,
                isIncludedInBase: true,
            },
        });
        // 4. Publish PricingVersion v1 with tuition + govt RTO fee (dueBeforeTest)
        const pv1 = await catalog.publishPricingVersion(adminCtx, {
            productId: lmvCourse.id,
            effectiveFrom: '2026-01-01T00:00:00.000Z',
            currency: 'INR',
            feeComponents: [
                {
                    name: 'Course Tuition',
                    description: '20 practical + 4 simulator',
                    componentType: FeeComponentType.TUITION,
                    amount: '12000.00',
                    currency: 'INR',
                    taxClassificationCode: 'SAC_999293',
                    isGovernmentFee: false,
                    dueBeforeTest: false,
                    isOptional: false,
                    isIncludedInBase: true,
                },
                {
                    name: 'RTO LL & DL Statutory Fee',
                    description: 'Government licence fee',
                    componentType: FeeComponentType.GOVT_RTO_FEE,
                    amount: '1250.50',
                    currency: 'INR',
                    taxClassificationCode: 'GOVT_FEE',
                    isGovernmentFee: true,
                    dueBeforeTest: true,
                    isOptional: false,
                    isIncludedInBase: true,
                },
            ],
        });
        assert.equal(pv1.totalBaseAmount, '13250.50');
        // 5. Create immutable PricingSnapshot (with add-on + discount)
        const snap1 = await catalog.createPricingSnapshot(adminCtx, {
            idempotencyKey: 'snap-enroll-1',
            productId: lmvCourse.id,
            branchId: branch1,
            selectedAddonIds: [pickupAddon.id],
            discountAmount: '500.00',
            discountLabel: 'Early Bird',
        });
        // Idempotent replay returns exact same snapshot
        const snap1Replay = await catalog.createPricingSnapshot(adminCtx, {
            idempotencyKey: 'snap-enroll-1',
            productId: lmvCourse.id,
            branchId: branch1,
            selectedAddonIds: [pickupAddon.id],
            discountAmount: '500.00',
            discountLabel: 'Early Bird',
        });
        assert.equal(snap1Replay.id, snap1.id);
        assert.equal(snap1.totalAmount, '14250.50');
        assert.equal(snap1.governmentFeeTotal, '1250.50');
        assert.equal(snap1.dueBeforeTestTotal, '1250.50');
        assert.equal(snap1.extraPracticalLessonRate, '500.00');
        assert.equal(snap1.requiresLicenceTrack, true);
        assert.equal(snap1.requiresDualControl, true);
        // 6. Publish PricingVersion v2 with higher price — historical snapshot remains unchanged
        await catalog.publishPricingVersion(adminCtx, {
            productId: lmvCourse.id,
            effectiveFrom: '2026-06-01T00:00:00.000Z',
            currency: 'INR',
            feeComponents: [
                {
                    name: 'Course Tuition',
                    description: 'Updated price',
                    componentType: FeeComponentType.TUITION,
                    amount: '15000.00',
                    currency: 'INR',
                    taxClassificationCode: 'SAC_999293',
                    isGovernmentFee: false,
                    dueBeforeTest: false,
                    isOptional: false,
                    isIncludedInBase: true,
                },
            ],
        });
        assert.equal(catalog.getSnapshot(fixtures.schools.schoolA.id, snap1.id)?.totalAmount, '14250.50');
    });
    it('8.4 Next-course pathways owned by Phase 4 and UI sections complete', async () => {
        const { catalog, fixtures } = setup();
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const c1 = await catalog.createProduct(adminCtx, {
            productType: ProductType.COURSE_PACKAGE,
            name: 'Beginner LMV',
            code: 'C1',
            description: 'Base',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            entitlementTemplate: {
                practicalLessonCount: 15,
                practicalLessonDurationMinutes: 45,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 120,
            },
        });
        const c2 = await catalog.createProduct(adminCtx, {
            productType: ProductType.REFRESHER,
            name: 'Defensive Highway',
            code: 'C2',
            description: 'Next',
            vehicleCategory: 'FOUR_WHEELER_CAR',
            requiresLicenceTrack: false,
            entitlementTemplate: {
                practicalLessonCount: 3,
                practicalLessonDurationMinutes: 60,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 60,
            },
        });
        const updated = await catalog.configureNextCoursePathways(adminCtx, c1.id, [
            { targetProductId: c2.id, displayOrder: 1, displayPitch: 'Master highway driving', discountNote: '10% alumni off' },
        ]);
        assert.equal(updated.nextCoursePathways.length, 1);
        assert.equal(updated.nextCoursePathways[0].targetProductId, c2.id);
        assert.equal(COURSE_BUILDER_SECTIONS.length, 6);
    });
    it('8.6 Enforces permissions, branch availability, and cross-school isolation', async () => {
        const { catalog, fixtures } = setup();
        const instCtx = {
            ...fixtures.contexts.schoolABranch1,
            actor: { userId: 'inst-no-course', isSystem: false, schoolRole: SchoolRole.INSTRUCTOR },
        };
        await assert.rejects(() => catalog.createProduct(instCtx, {
            productType: ProductType.COURSE_PACKAGE,
            name: 'Unauthorized',
            code: 'NOPE',
            description: 'No perm',
            vehicleCategory: 'LMV',
            entitlementTemplate: {
                practicalLessonCount: 1,
                practicalLessonDurationMinutes: 45,
                simulatorSessionCount: 0,
                simulatorDurationMinutes: 0,
                theoryClassCount: 0,
                includesTheoryAccess: false,
                validityDays: 30,
            },
        }), ForbiddenError);
        // Cross-school branch rejected
        await assert.rejects(() => catalog.listCatalogForBranch(fixtures.contexts.schoolAAdmin, fixtures.branches.schoolBBranch1.id), TenantAuthorizationError);
    });
});
//# sourceMappingURL=courses-pricing-snapshots.test.js.map