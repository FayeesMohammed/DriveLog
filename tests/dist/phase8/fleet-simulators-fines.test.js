import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, BreakdownSeverity, createMultiSchoolTestFixtures, EventProcessingStatus, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, FakeSessionExecutionLookupAdapter, FineAttributionSource, FineResponsibilityStatus, MembershipKind, PriorityClass, SchoolRole, SystemRoleKey, TransmissionType, VehicleDocEnforcementMode, VehicleDocStatus, VehicleOperationalStatus, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EventSchemaRegistry, FleetError, FleetService, IdempotencyService, InMemoryAuditLogService, RolesService, SchoolSettingsService, SessionService, TenantAuthorizationError, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE8_UI_PAGES } from '@driveflow/web';
describe('Phase 8: Fleet, Simulators, Document Enforcement, Breakdowns, Clearances & Traffic Fines', () => {
    it('8.1-8.7 Vehicles (hasDualControl), Simulators, Phase 3 Doc Enforcement, Breakdowns, Clearance & Fine Driver Attribution', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-8', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const sessionLookup = new FakeSessionExecutionLookupAdapter();
        const fleet = new FleetService(platformStore, authz, settings, sessionLookup, idempotency, audit, outbox);
        const fixtures = createMultiSchoolTestFixtures();
        platformStore.schools.set(fixtures.schools.schoolA.id, fixtures.schools.schoolA);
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
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        // 1. Create dual-control vehicle & simulator
        const car = await fleet.createVehicle(adminCtx, {
            branchId: branch1,
            registrationNumber: 'KL-01-AB-1234',
            make: 'Maruti',
            model: 'Swift',
            year: 2025,
            fuelType: 'PETROL',
            seatingCapacity: 4,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
            currentOdometerKm: 1200,
        });
        assert.equal(car.hasDualControl, true);
        const sim = await fleet.createSimulator(adminCtx, {
            branchId: branch1,
            stationCode: 'SIM-01',
            name: 'Car Simulator Bay 1',
            simulatorType: 'FOUR_WHEELER_SIMULATOR',
        });
        assert.equal(sim.operationalStatus, VehicleOperationalStatus.AVAILABLE);
        // 2. Phase 3 vehicleDocEnforcementMode = BLOCK blocks reservation without verified docs
        await settings.updateSchoolSettings(adminCtx, {
            vehicleDocEnforcementMode: VehicleDocEnforcementMode.BLOCK,
        });
        assert.throws(() => fleet.reserveVehicle(fixtures.schools.schoolA.id, car.id), FleetError);
        const doc = await fleet.addVehicleDocument(adminCtx, {
            vehicleId: car.id,
            documentType: 'INSURANCE',
            isMandatory: true,
            expiryDate: '2028-01-01',
            fileId: 'file-ins-1',
        });
        await fleet.verifyVehicleDocument(adminCtx, car.id, doc.id, VehicleDocStatus.VALID);
        // Reservation keeps status RESERVED (not IN_USE)
        const reserved = fleet.reserveVehicle(fixtures.schools.schoolA.id, car.id);
        assert.equal(reserved.operationalStatus, VehicleOperationalStatus.RESERVED);
        // Phase 10 session start transitions to IN_USE & updates odometer
        const inUse = await fleet.handlePhase10SessionStart(adminCtx, {
            idempotencyKey: 'p10-start-1',
            vehicleId: car.id,
            startingOdometerKm: 1250,
        });
        assert.equal(inUse.operationalStatus, VehicleOperationalStatus.IN_USE);
        assert.equal(inUse.currentOdometerKm, 1250);
        // 3. Urgent breakdown emits CRITICAL events and requires passed inspection before clearance
        await fleet.reportBreakdown(adminCtx, {
            vehicleId: car.id,
            severity: BreakdownSeverity.HIGH,
            faultNotes: 'Clutch cable snapped at 6:15 AM',
        });
        const critEvents = outbox
            .listByStatus(EventProcessingStatus.PENDING)
            .filter((e) => e.priority === PriorityClass.CRITICAL);
        assert.ok(critEvents.some((e) => e.eventType === 'VEHICLE_BREAKDOWN'));
        assert.ok(critEvents.some((e) => e.eventType === 'VEHICLE_UNAVAILABLE'));
        await assert.rejects(() => fleet.clearVehicleForService(adminCtx, car.id), FleetError);
        await fleet.recordInspection(adminCtx, {
            vehicleId: car.id,
            inspectionType: 'MAINTENANCE',
            passed: true,
        });
        const cleared = await fleet.clearVehicleForService(adminCtx, car.id);
        assert.equal(cleared.operationalStatus, VehicleOperationalStatus.AVAILABLE);
        // 4. VehicleFine automatic driver attribution via Phase 10 execution window
        sessionLookup.addExecutionWindow({
            schoolId: fixtures.schools.schoolA.id,
            vehicleId: car.id,
            startIso: '2026-03-10T09:00:00.000Z',
            endIso: '2026-03-10T10:00:00.000Z',
            executionId: 'exec-101',
            instructorId: 'inst-1',
            studentId: 'stu-1',
        });
        const fine = await fleet.recordFine(adminCtx, {
            vehicleId: car.id,
            challanReferenceNumber: 'CH-2026-999',
            violationType: 'SIGNAL_JUMP',
            violationTimestamp: '2026-03-10T09:30:00.000Z',
            location: 'MG Road Junction',
            amount: '1000.00',
            currency: 'INR',
            dueDate: '2026-04-10',
        });
        assert.equal(fine.attributionSource, FineAttributionSource.PHASE_10_EXECUTION);
        assert.equal(fine.attributedInstructorId, 'inst-1');
        assert.equal(fine.responsibilityStatus, FineResponsibilityStatus.PENDING_REVIEW);
        // 5. Repeat-breakdown ranking & running cost report
        const ranking = fleet.getRepeatBreakdownRanking(fixtures.schools.schoolA.id);
        assert.equal(ranking[0].breakdownCount, 1);
        assert.equal(ranking[0].totalRunningCost, '1000.00');
        assert.equal(PHASE8_UI_PAGES.length, 7);
        // 6. Cross-school branch isolation
        await assert.rejects(() => fleet.createVehicle(adminCtx, {
            branchId: fixtures.branches.schoolBBranch1.id,
            registrationNumber: 'CROSS-1',
            make: 'X',
            model: 'Y',
            year: 2025,
            fuelType: 'PETROL',
            seatingCapacity: 4,
            vehicleCategory: 'CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
        }), TenantAuthorizationError);
    });
});
//# sourceMappingURL=fleet-simulators-fines.test.js.map