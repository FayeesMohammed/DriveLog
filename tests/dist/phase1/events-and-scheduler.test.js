import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMultiSchoolTestFixtures, EventProcessingStatus, FakeNotificationDeliveryAdapter, PriorityClass, } from '@driveflow/contracts';
import { EventSchemaRegistry, EventSchemaValidationError, IdempotencyService, InMemoryAuditLogService, localTimeToUtc, SchedulerService, TenantAuthorizationError, TransactionalOutboxService, } from '@driveflow/api';
describe('Phase 1: Outbox, Priority Lanes, Scheduler, Timezones & Reminder Integration', () => {
    function setup() {
        const audit = new InMemoryAuditLogService();
        const registry = new EventSchemaRegistry();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(registry, idempotency, audit, {
            [PriorityClass.CRITICAL]: { maxRetries: 2, baseRetryDelayMs: 10 },
            [PriorityClass.NORMAL]: { maxRetries: 2, baseRetryDelayMs: 10 },
            [PriorityClass.LOW]: { maxRetries: 2, baseRetryDelayMs: 10 },
        });
        const fakeNotif = new FakeNotificationDeliveryAdapter();
        const scheduler = new SchedulerService(outbox, audit, fakeNotif, 'worker-1');
        const fixtures = createMultiSchoolTestFixtures();
        return { audit, registry, idempotency, outbox, fakeNotif, scheduler, fixtures };
    }
    it('17.6 & 17.7 Outbox priority lanes isolate CRITICAL from LOW flood, retry, dead-letter, and replay', async () => {
        const { outbox, fixtures } = setup();
        const order = [];
        outbox.registerHandler('disruption.triggered', async (evt) => {
            order.push(`CRITICAL:${evt.eventId}`);
        });
        outbox.registerHandler('school.created', async (evt) => {
            order.push(`LOW:${evt.eventId}`);
        });
        for (let i = 0; i < 10; i += 1) {
            await outbox.enqueueInTransaction(null, {
                eventType: 'school.created',
                schoolId: fixtures.schools.schoolA.id,
                correlationId: `c-low-${i}`,
                idempotencyKey: `low-${i}`,
                priority: PriorityClass.LOW,
                producer: 'test',
                payload: {
                    schoolId: fixtures.schools.schoolA.id,
                    code: 'A',
                    name: 'A',
                    timezone: 'UTC',
                },
            });
        }
        const crit = await outbox.enqueueInTransaction(null, {
            eventType: 'disruption.triggered',
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
            correlationId: 'c-crit',
            idempotencyKey: 'crit-1',
            priority: PriorityClass.CRITICAL,
            producer: 'test',
            payload: { disruptionId: 'd-1' },
        });
        const processedCrit = await outbox.processLane(PriorityClass.CRITICAL);
        assert.equal(processedCrit, 1);
        assert.deepEqual(order, [`CRITICAL:${crit.eventId}`]);
        assert.equal(outbox.getEvent(crit.eventId)?.status, EventProcessingStatus.PROCESSED);
        let shouldFail = true;
        outbox.registerHandler('branch.created', async () => {
            if (shouldFail)
                throw new Error('Downstream unavailable');
        });
        const failing = await outbox.enqueueInTransaction(null, {
            eventType: 'branch.created',
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
            correlationId: 'c-fail',
            idempotencyKey: 'fail-1',
            priority: PriorityClass.NORMAL,
            producer: 'test',
            payload: {
                schoolId: fixtures.schools.schoolA.id,
                branchId: fixtures.branches.schoolABranch1.id,
                name: 'HQ',
            },
        });
        await outbox.processLane(PriorityClass.NORMAL, 50, new Date(Date.now() + 1000));
        assert.equal(outbox.getEvent(failing.eventId)?.status, EventProcessingStatus.FAILED);
        await outbox.processLane(PriorityClass.NORMAL, 50, new Date(Date.now() + 5000));
        assert.equal(outbox.getEvent(failing.eventId)?.status, EventProcessingStatus.DEAD_LETTERED);
        await assert.rejects(() => outbox.replayDeadLetter(fixtures.contexts.schoolBAdmin, failing.eventId), TenantAuthorizationError);
        shouldFail = false;
        await outbox.replayDeadLetter(fixtures.contexts.schoolAAdmin, failing.eventId);
        await outbox.processLane(PriorityClass.NORMAL);
        assert.equal(outbox.getEvent(failing.eventId)?.status, EventProcessingStatus.PROCESSED);
    });
    it('17.8 Event schema registry rejects invalid payloads and unsupported versions', () => {
        const { registry } = setup();
        assert.throws(() => registry.validate('school.created', 1, { schoolId: 's1' }), EventSchemaValidationError);
        assert.throws(() => registry.validate('school.created', 99, { schoolId: 's1' }), EventSchemaValidationError);
    });
    it('17.8 & 17.9 Scheduler handles timezones/DST, prevents duplicate execution, and integrates reminder contracts via fake Phase 17 port', async () => {
        const { scheduler, fakeNotif, fixtures } = setup();
        const winterUtc = localTimeToUtc('2026-01-15T09:00:00', 'America/New_York');
        assert.equal(winterUtc.toISOString(), '2026-01-15T14:00:00.000Z');
        const summerUtc = localTimeToUtc('2026-07-15T09:00:00', 'America/New_York');
        assert.equal(summerUtc.toISOString(), '2026-07-15T13:00:00.000Z');
        await scheduler.scheduleReminder(fixtures.contexts.schoolAAdmin, {
            reminderKey: 'lesson-rem-1',
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
            recipientRef: 'student-a-1',
            notificationType: 'LESSON_REMINDER',
            fireAt: '2026-02-01T10:00:00.000Z',
            payloadRef: 'lesson-101',
        });
        await scheduler.scheduleReminder(fixtures.contexts.schoolAAdmin, {
            reminderKey: 'lesson-rem-1',
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
            recipientRef: 'student-a-1',
            notificationType: 'LESSON_REMINDER',
            fireAt: '2026-02-01T11:00:00.000Z',
            payloadRef: 'lesson-101',
        });
        const ran = await scheduler.runDueJobs(new Date('2026-02-01T11:05:00.000Z'));
        assert.equal(ran, 1);
        assert.equal(fakeNotif.deliveredReminders.length, 1);
        assert.equal(fakeNotif.deliveredReminders[0].schoolId, fixtures.schools.schoolA.id);
        const ranAgain = await scheduler.runDueJobs(new Date('2026-02-01T11:06:00.000Z'));
        assert.equal(ranAgain, 0);
        assert.equal(fakeNotif.deliveredReminders.length, 1);
    });
});
//# sourceMappingURL=events-and-scheduler.test.js.map