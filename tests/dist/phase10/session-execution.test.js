import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BookingType, BranchRestrictionMode, createMultiSchoolTestFixtures, EventProcessingStatus, FakeGuardianLinkLookupAdapter, FakeNotificationDeliveryAdapter, GroupAttendanceStatus, MembershipKind, PinVerificationMode, PinVerificationStage, PriorityClass, QualificationVerificationStatus, SchoolRole, SessionExecutionStatus, SessionOutcomeCode, SosCategory, SystemRoleKey, TransmissionType, VehicleDocStatus, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, createInMemoryPlatformStore, EntitlementLedgerService, EventSchemaRegistry, FleetService, IdempotencyService, InMemoryAuditLogService, InstructorService, RolesService, SchedulerService, SchedulingService, SchoolSettingsService, SessionExecutionError, SessionExecutionService, SessionOutcomeMatrixService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE10_UI_PAGES } from '@driveflow/web';
describe('Phase 10: Live Session Execution, PINs, Checklists, Group Theory, SOS & CompletedWorkRecord', () => {
    it('7.1-7.6 Live execution, Phase 3 PIN & outcome matrix, Phase 8 odometer/fine lookup, Phase 9 practised history, SOS breakdown & CompletedWorkRecord', async () => {
        const platformStore = createInMemoryPlatformStore();
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-10', audit);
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
        let instSvc;
        const authz = new AuthorizationService(phase2Store, { getAssignedStudentIds: (p) => instSvc.getAssignedStudentIds(p) }, new FakeGuardianLinkLookupAdapter(), audit);
        const settings = new SchoolSettingsService(platformStore, authz, audit, outbox);
        const matrix = new SessionOutcomeMatrixService(authz, audit, outbox);
        instSvc = new InstructorService(platformStore, authz, audit, outbox);
        const ledger = new EntitlementLedgerService(authz, matrix, idempotency, audit, outbox);
        const scheduler = new SchedulerService(outbox, audit, new FakeNotificationDeliveryAdapter(), 'w-10');
        let execSvc;
        const fleet = new FleetService(platformStore, authz, settings, { findExecutionByVehicleAndTime: (p) => execSvc.findExecutionByVehicleAndTime(p) }, idempotency, audit, outbox);
        const scheduling = new SchedulingService(platformStore, authz, settings, instSvc, fleet, ledger, { getMostPractisedVehiclesForStudent: (p) => execSvc.getMostPractisedVehiclesForStudent(p) }, scheduler, idempotency, audit, outbox);
        execSvc = new SessionExecutionService(authz, settings, matrix, fleet, scheduling, ledger, idempotency, audit, outbox);
        const adminCtx = fixtures.contexts.schoolAAdmin;
        const branch1 = fixtures.branches.schoolABranch1.id;
        // Configure Phase 3 PIN REQUIRED at PICKUP_AND_DROPOFF
        await settings.updateSchoolSettings(adminCtx, {
            pinVerificationMode: PinVerificationMode.REQUIRED,
            pinVerificationStage: PinVerificationStage.PICKUP_AND_DROPOFF,
        });
        // Setup instructor, vehicle, grant, and booking
        const inst = await instSvc.createInstructor(adminCtx, {
            userId: 'usr-inst-10',
            employeeId: 'EMP-10',
            fullName: 'Vikram Singh',
            branchIds: [branch1],
            joiningDate: '2026-01-01',
            vehicleCategoriesTaught: ['FOUR_WHEELER_CAR'],
            transmissionsTaught: [TransmissionType.MANUAL],
        });
        const qual = await instSvc.addQualification(adminCtx, {
            instructorId: inst.id,
            name: 'DIL',
            certificateNumber: 'DIL-10',
            issuingAuthority: 'RTO',
            issueDate: '2025-01-01',
            expiryDate: '2028-01-01',
            isMandatory: true,
        });
        await instSvc.verifyQualification(adminCtx, inst.id, qual.id, QualificationVerificationStatus.VERIFIED);
        const car = await fleet.createVehicle(adminCtx, {
            branchId: branch1,
            registrationNumber: 'KL-01-1010',
            make: 'Tata',
            model: 'Altroz',
            year: 2025,
            fuelType: 'PETROL',
            seatingCapacity: 4,
            vehicleCategory: 'FOUR_WHEELER_CAR',
            transmissionType: TransmissionType.MANUAL,
            hasDualControl: true,
            currentOdometerKm: 500,
        });
        const doc = await fleet.addVehicleDocument(adminCtx, {
            vehicleId: car.id,
            documentType: 'INSURANCE',
            isMandatory: true,
            expiryDate: '2028-01-01',
            fileId: 'file-10',
        });
        await fleet.verifyVehicleDocument(adminCtx, car.id, doc.id, VehicleDocStatus.VALID);
        const grant = await ledger.allocateFromSnapshot(adminCtx, {
            studentId: 'stu-10',
            enrollmentId: 'enr-10',
            totalCredits: 5,
            validityDays: 90,
        });
        const bkg = await scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-10-1',
            branchId: branch1,
            bookingType: BookingType.PRACTICAL_LESSON,
            studentId: 'stu-10',
            grantId: grant.id,
            enrollmentId: 'enr-10',
            instructorId: inst.id,
            vehicleId: car.id,
            startAtUtc: '2026-04-01T09:00:00.000Z',
            endAtUtc: '2026-04-01T10:00:00.000Z',
        });
        // 1. Blocked if pickup PIN or pre-use checklist missing
        await assert.rejects(() => execSvc.startSession(adminCtx, {
            idempotencyKey: 'start-fail-1',
            bookingId: bkg.id,
            pickupPinVerified: false,
            preUseChecklistPassed: true,
            startingOdometerKm: 500,
        }), SessionExecutionError);
        const exec = await execSvc.startSession(adminCtx, {
            idempotencyKey: 'start-ok-1',
            bookingId: bkg.id,
            pickupPinVerified: true,
            preUseChecklistPassed: true,
            startingOdometerKm: 500,
            startedAtUtc: '2026-04-01T09:02:00.000Z',
        });
        assert.equal(exec.status, SessionExecutionStatus.IN_PROGRESS);
        // 2. Finalization blocked if dropoff PIN missing or odometer decreases
        await assert.rejects(() => execSvc.finalizeSession(adminCtx, {
            idempotencyKey: 'fin-fail-1',
            executionId: exec.id,
            outcome: SessionOutcomeCode.COMPLETED,
            dropoffPinVerified: false,
            endingOdometerKm: 520,
        }), SessionExecutionError);
        const fin1 = await execSvc.finalizeSession(adminCtx, {
            idempotencyKey: 'fin-ok-1',
            executionId: exec.id,
            outcome: SessionOutcomeCode.COMPLETED,
            dropoffPinVerified: true,
            postUseChecklistPassed: true,
            endingOdometerKm: 520,
            endedAtUtc: '2026-04-01T09:47:00.000Z',
        });
        assert.equal(fin1.execution.status, SessionExecutionStatus.COMPLETED);
        assert.equal(fin1.workRecord?.actualDurationMinutes, 45);
        assert.equal(ledger.getGrant(fixtures.schools.schoolA.id, grant.id)?.consumedCredits, 1);
        // 3. Phase 8 fine lookup & Phase 9 practised-vehicle lookup work via Phase 10
        const driverHit = await fleet.recordFine(adminCtx, {
            vehicleId: car.id,
            challanReferenceNumber: 'CH-10-1',
            violationType: 'SPEEDING',
            violationTimestamp: '2026-04-01T09:30:00.000Z',
            location: 'Ring Road',
            amount: '500.00',
            currency: 'INR',
            dueDate: '2026-05-01',
        });
        assert.equal(driverHit.attributedInstructorId, inst.id);
        const practised = await execSvc.getMostPractisedVehiclesForStudent({
            schoolId: fixtures.schools.schoolA.id,
            studentId: 'stu-10',
        });
        assert.equal(practised[0].vehicleId, car.id);
        // 4. Group theory attendance
        const grpBkg = await scheduling.createBooking(adminCtx, {
            idempotencyKey: 'bkg-grp-10',
            branchId: branch1,
            bookingType: BookingType.GROUP_THEORY_SESSION,
            studentId: 'stu-10',
            instructorId: inst.id,
            theoryTopicRef: 'topic-road-signs-v1',
            startAtUtc: '2026-04-02T09:00:00.000Z',
            endAtUtc: '2026-04-02T10:00:00.000Z',
        });
        const grpExec = await execSvc.startSession(adminCtx, {
            idempotencyKey: 'start-grp-10',
            bookingId: grpBkg.id,
            pickupPinVerified: true,
        });
        const withAtt = await execSvc.markGroupAttendance(adminCtx, grpExec.id, [
            { studentId: 'stu-10', status: GroupAttendanceStatus.PRESENT },
            { studentId: 'stu-11', status: GroupAttendanceStatus.ABSENT },
        ]);
        assert.equal(withAtt.groupAttendance.length, 2);
        // 5. SOS emergency with BREAKDOWN triggers Phase 8 breakdown CRITICAL event
        await execSvc.triggerSos(adminCtx, {
            idempotencyKey: 'sos-brk-10',
            branchId: branch1,
            executionId: exec.id,
            bookingId: bkg.id,
            vehicleId: car.id,
            category: SosCategory.BREAKDOWN,
            notes: 'Engine overheating mid-lesson',
        });
        const sosEvents = outbox
            .listByStatus(EventProcessingStatus.PENDING)
            .filter((e) => e.priority === PriorityClass.CRITICAL);
        assert.ok(sosEvents.some((e) => e.eventType === 'SOS_INCIDENT_CREATED'));
        assert.ok(sosEvents.some((e) => e.eventType === 'VEHICLE_BREAKDOWN'));
        assert.equal(PHASE10_UI_PAGES.length, 7);
    });
});
//# sourceMappingURL=session-execution.test.js.map