import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMultiSchoolTestFixtures, OfflineRequestState, SettingScope, } from '@driveflow/contracts';
import { createInMemoryPlatformStore, FileValidationError, IdempotencyConflictError, IdempotencyService, InMemoryAuditLogService, PiiSafeLogger, PrivateFileStorageService, SettingsService, TenantAuthorizationError, } from '@driveflow/api';
import { InMemoryOfflineStorage, OfflineRequestQueue } from '@driveflow/web';
describe('Phase 1: Shared Services (Idempotency, File Storage, Logging, Settings, Offline Queue)', () => {
    it('17.8 Idempotency handles concurrent duplicates, replays responses, and rejects payload mismatch', async () => {
        const idempotency = new IdempotencyService();
        let executions = 0;
        const p1 = idempotency.executeIdempotent({
            schoolId: 'school-a',
            operation: 'create-booking',
            key: 'key-1',
            payload: { slot: '10:00' },
            handler: async () => {
                executions += 1;
                return { id: 'b-1' };
            },
        });
        const p2 = idempotency.executeIdempotent({
            schoolId: 'school-a',
            operation: 'create-booking',
            key: 'key-1',
            payload: { slot: '10:00' },
            handler: async () => {
                executions += 1;
                return { id: 'b-2' };
            },
        });
        const [r1, r2] = await Promise.all([p1, p2]);
        assert.equal(executions, 1);
        assert.deepEqual(r1.response, { id: 'b-1' });
        assert.deepEqual(r2.response, { id: 'b-1' });
        assert.equal(r2.replayed, true);
        await assert.rejects(() => idempotency.executeIdempotent({
            schoolId: 'school-a',
            operation: 'create-booking',
            key: 'key-1',
            payload: { slot: '11:00' },
            handler: async () => ({ id: 'b-3' }),
        }), IdempotencyConflictError);
    });
    it('17.8 Private file storage validates magic bytes, size, signed URL expiry, and blocks cross-school access', async () => {
        const audit = new InMemoryAuditLogService();
        const storage = new PrivateFileStorageService(audit, 'secret-1', 1024);
        const fixtures = createMultiSchoolTestFixtures();
        const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
        const meta = await storage.uploadPrivateFile(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            originalFilename: 'license.pdf',
            declaredContentType: 'application/pdf',
            content: pdfBytes,
            uploadedByUserId: fixtures.contexts.schoolAAdmin.actor.userId,
        });
        assert.equal(meta.detectedContentType, 'application/pdf');
        await assert.rejects(() => storage.getSignedDownloadUrl(fixtures.contexts.schoolBAdmin, meta.fileId), TenantAuthorizationError);
        await assert.rejects(() => storage.uploadPrivateFile(fixtures.contexts.schoolAAdmin, {
            schoolId: fixtures.schools.schoolA.id,
            originalFilename: 'fake.png',
            declaredContentType: 'image/png',
            content: new Uint8Array([0x00, 0x01, 0x02, 0x03]),
            uploadedByUserId: fixtures.contexts.schoolAAdmin.actor.userId,
        }), FileValidationError);
    });
    it('17.8 PII-safe logger redacts emails, phone numbers, tokens, and secrets', () => {
        const entries = [];
        const logger = new PiiSafeLogger((e) => entries.push(e));
        const entry = logger.log('INFO', 'User john.doe@example.com called +1-555-123-4567', {
            correlationId: 'corr-1',
            schoolId: 'school-a',
            metadata: {
                password: 'my-secret-password',
                email: 'john.doe@example.com',
                note: 'Bearer abcdef123456',
            },
        });
        assert.equal(entry.message.includes('john.doe@example.com'), false);
        assert.equal(entry.message.includes('555-123-4567'), false);
        assert.equal(entry.metadata?.password, '[REDACTED]');
        assert.equal(entry.metadata?.email, '[REDACTED]');
        assert.equal(entry.metadata?.note, 'Bearer [REDACTED]');
    });
    it('Settings precedence resolves Platform -> School -> Branch override', async () => {
        const store = createInMemoryPlatformStore();
        const fixtures = createMultiSchoolTestFixtures();
        store.branches.set(fixtures.branches.schoolABranch1.id, fixtures.branches.schoolABranch1);
        const settings = new SettingsService(store);
        settings.setSetting({ scope: SettingScope.PLATFORM, key: 'lesson.duration', value: 60 });
        assert.equal((await settings.getEffectiveSetting({ key: 'lesson.duration', schoolId: fixtures.schools.schoolA.id })).value, 60);
        settings.setSetting({ scope: SettingScope.SCHOOL, schoolId: fixtures.schools.schoolA.id, key: 'lesson.duration', value: 45 });
        assert.equal((await settings.getEffectiveSetting({ key: 'lesson.duration', schoolId: fixtures.schools.schoolA.id })).value, 45);
        settings.setSetting({
            scope: SettingScope.BRANCH,
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
            key: 'lesson.duration',
            value: 90,
        });
        assert.equal((await settings.getEffectiveSetting({
            key: 'lesson.duration',
            schoolId: fixtures.schools.schoolA.id,
            branchId: fixtures.branches.schoolABranch1.id,
        })).value, 90);
    });
    it('17.8 Offline request queue persists locally, prevents duplicate replay, blocks financial ops, and never fakes confirmation', async () => {
        let online = false;
        let serverCalls = 0;
        const queue = new OfflineRequestQueue(new InMemoryOfflineStorage(), async () => {
            serverCalls += 1;
            if (!online)
                return { ok: false, error: 'Offline' };
            return { ok: true };
        });
        await assert.rejects(() => queue.enqueue({
            idempotencyKey: 'fin-1',
            actionType: 'PAYMENT_CAPTURE',
            schoolId: 'school-a',
            userId: 'u1',
            payload: { amount: 100 },
        }));
        const item = await queue.enqueue({
            idempotencyKey: 'sos-1',
            actionType: 'SOS_REQUEST',
            schoolId: 'school-a',
            branchId: 'branch-a-1',
            userId: 'u1',
            payload: { lat: 12.34 },
        });
        assert.equal(item.state, OfflineRequestState.PENDING_LOCAL);
        const failRes = await queue.flush();
        assert.equal(failRes.failed, 1);
        assert.equal((await queue.list())[0].state, OfflineRequestState.FAILED);
        online = true;
        const okRes = await queue.flush();
        assert.equal(okRes.confirmed, 1);
        assert.equal((await queue.list())[0].state, OfflineRequestState.CONFIRMED);
        await queue.flush();
        assert.equal(serverCalls, 2);
    });
});
//# sourceMappingURL=shared-services.test.js.map