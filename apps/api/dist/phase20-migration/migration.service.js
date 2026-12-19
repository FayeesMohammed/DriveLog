import crypto from 'node:crypto';
import { AuditAction, ExistingLicenceStatus, LLValidityStatus, MigrationBatchStatus, PriorityClass, } from '@driveflow/contracts';
import { formatMinorToDecimal, parseDecimalToMinor, } from '../phase4-courses/decimal.js';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class MigrationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'MigrationError';
    }
}
export class Phase20MigrationService {
    platformStore;
    authz;
    students;
    ledger;
    licenceApps;
    finance;
    idempotency;
    auditLog;
    outbox;
    batches = new Map();
    committedLegacyRefs = new Set();
    constructor(platformStore, authz, students, ledger, licenceApps, finance, idempotency, auditLog, outbox) {
        this.platformStore = platformStore;
        this.authz = authz;
        this.students = students;
        this.ledger = ledger;
        this.licenceApps = licenceApps;
        this.finance = finance;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    async stageAndPreviewBatch(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_VIEW_MIGRATION');
        const errors = [];
        const warnings = [];
        const seenRefs = new Set();
        for (const row of input.rows) {
            if (seenRefs.has(row.legacyRef) || this.committedLegacyRefs.has(`${ctx.schoolId}::${row.legacyRef}`)) {
                errors.push({
                    legacyRef: row.legacyRef,
                    severity: 'ERROR',
                    message: `Duplicate legacyRef ${row.legacyRef}`,
                });
            }
            seenRefs.add(row.legacyRef);
            const branch = this.platformStore.branches.get(row.branchId);
            if (!branch || branch.schoolId !== ctx.schoolId) {
                errors.push({
                    legacyRef: row.legacyRef,
                    severity: 'ERROR',
                    message: `Invalid branchId ${row.branchId} for school`,
                });
            }
            if (row.remainingLessonCredits < 0 ||
                parseDecimalToMinor(row.openingReceivableAmount) < 0n ||
                parseDecimalToMinor(row.openingGovtFeePendingAmount) < 0n) {
                errors.push({
                    legacyRef: row.legacyRef,
                    severity: 'ERROR',
                    message: 'Negative credits or opening balances are not allowed',
                });
            }
            if (row.existingLicenceStatus === ExistingLicenceStatus.HAS_LL &&
                (!row.llIssueDate || !row.llValidUntil)) {
                warnings.push({
                    legacyRef: row.legacyRef,
                    severity: 'WARNING',
                    message: 'HAS_LL missing issue/validUntil dates -> flagged DATE_REQUIRES_VERIFICATION',
                });
            }
        }
        const batch = {
            id: `mig_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: input.branchId,
            status: errors.length > 0
                ? MigrationBatchStatus.VALIDATION_FAILED
                : MigrationBatchStatus.PREVIEWED,
            totalRows: input.rows.length,
            errors,
            warnings,
            reconciliation: null,
            createdById: ctx.actor.userId,
            committedAtUtc: null,
            rolledBackAtUtc: null,
            createdAtUtc: new Date().toISOString(),
        };
        this.batches.set(batch.id, {
            batch,
            rows: [...input.rows],
            openingBalanceRecordIds: [],
        });
        return batch;
    }
    async commitBatch(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_EXECUTE_MIGRATION');
        await this.authz.authorize(ctx, 'CAN_APPROVE_MIGRATION');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase20.commitMigrationBatch',
            key: input.idempotencyKey,
            payload: input,
            handler: async () => {
                const state = this.batches.get(input.migrationBatchId);
                if (!state || state.batch.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('MigrationBatch not found in school');
                }
                if (state.batch.status === MigrationBatchStatus.VALIDATION_FAILED) {
                    throw new MigrationError('Cannot commit batch with validation errors');
                }
                if (state.batch.warnings.length > 0 && !input.acknowledgeWarnings) {
                    throw new MigrationError('Batch has warnings; acknowledgeWarnings=true is required');
                }
                let importedStudents = 0;
                let sourceLl = 0;
                let importedLl = 0;
                let llDateVerify = 0;
                let sourceCredits = 0;
                let importedCredits = 0;
                let sourceRecMinor = 0n;
                let importedRecMinor = 0n;
                let sourceGovtMinor = 0n;
                let importedGovtMinor = 0n;
                for (const row of state.rows) {
                    // Step 5 (Phase 6): Student Profile
                    const created = await this.students.createStudent(ctx, {
                        preferredBranchId: row.branchId,
                        fullName: row.fullName,
                        phone: row.phone,
                        existingLicenceStatus: row.existingLicenceStatus,
                        existingLicenceNumber: row.llNumber ?? null,
                        existingLicenceExpiryDate: row.llValidUntil ?? null,
                    });
                    importedStudents += 1;
                    // Step 6 (Phase 13): Direct HAS_LL onboarding (no fake LL application)
                    if (row.existingLicenceStatus === ExistingLicenceStatus.HAS_LL) {
                        sourceLl += 1;
                        const ll = await this.licenceApps.onboardExistingLlValidity(ctx, {
                            branchId: row.branchId,
                            studentId: created.id,
                            vehicleCategories: [row.vehicleCategory],
                            ruleTemplateId: input.ruleTemplateId,
                            ruleVersionNumber: input.ruleVersionNumber,
                            llNumber: row.llNumber ?? null,
                            issueDate: row.llIssueDate ?? null,
                            validUntil: row.llValidUntil ?? null,
                        });
                        importedLl += 1;
                        if (ll.validityStatus === LLValidityStatus.DATE_REQUIRES_VERIFICATION) {
                            llDateVerify += 1;
                        }
                    }
                    // Step 7 (Phase 9): MIGRATION_ADJUSTMENT entitlement hook
                    if (row.remainingLessonCredits > 0) {
                        sourceCredits += row.remainingLessonCredits;
                        const grant = await this.ledger.applyMigrationAdjustment(ctx, {
                            idempotencyKey: `mig-ent-${state.batch.id}-${row.legacyRef}`,
                            migrationBatchId: state.batch.id,
                            sourceRef: row.legacyRef,
                            studentId: created.id,
                            purchasedCredits: row.remainingLessonCredits,
                            previouslyConsumedCredits: 0,
                            validUntilUtc: '2027-12-31T23:59:59.000Z',
                        });
                        importedCredits += grant.remainingCredits;
                    }
                    // Step 8 (Phase 15): OpeningBalanceMigrationRecord hook
                    const recMinor = parseDecimalToMinor(row.openingReceivableAmount);
                    const govtMinor = parseDecimalToMinor(row.openingGovtFeePendingAmount);
                    sourceRecMinor += recMinor;
                    sourceGovtMinor += govtMinor;
                    if (recMinor > 0n ||
                        govtMinor > 0n ||
                        parseDecimalToMinor(row.openingAdvanceCreditAmount) > 0n) {
                        const ob = await this.finance.importOpeningBalance(ctx, {
                            branchId: row.branchId,
                            migrationBatchId: state.batch.id,
                            studentId: created.id,
                            legacyRef: row.legacyRef,
                            openingReceivableAmount: row.openingReceivableAmount,
                            openingGovtFeePendingAmount: row.openingGovtFeePendingAmount,
                            openingAdvanceCreditAmount: row.openingAdvanceCreditAmount,
                            asOfDate: new Date().toISOString().slice(0, 10),
                            commit: true,
                        });
                        state.openingBalanceRecordIds.push(ob.id);
                        importedRecMinor += parseDecimalToMinor(ob.openingReceivableAmount);
                        importedGovtMinor += parseDecimalToMinor(ob.openingGovtFeePendingAmount);
                    }
                    this.committedLegacyRefs.add(`${ctx.schoolId}::${row.legacyRef}`);
                }
                const reconciliation = {
                    migrationBatchId: state.batch.id,
                    sourceStudentCount: state.rows.length,
                    importedStudentCount: importedStudents,
                    sourceLlCount: sourceLl,
                    importedLlCount: importedLl,
                    llDateRequiresVerificationCount: llDateVerify,
                    sourceRemainingCredits: sourceCredits,
                    importedRemainingCredits: importedCredits,
                    sourceOpeningReceivables: formatMinorToDecimal(sourceRecMinor),
                    importedOpeningReceivables: formatMinorToDecimal(importedRecMinor),
                    sourceOpeningGovtFees: formatMinorToDecimal(sourceGovtMinor),
                    importedOpeningGovtFees: formatMinorToDecimal(importedGovtMinor),
                    balanced: state.rows.length === importedStudents &&
                        sourceLl === importedLl &&
                        sourceCredits === importedCredits &&
                        sourceRecMinor === importedRecMinor &&
                        sourceGovtMinor === importedGovtMinor,
                };
                const committed = {
                    ...state.batch,
                    status: MigrationBatchStatus.COMMITTED,
                    reconciliation,
                    committedAtUtc: new Date().toISOString(),
                };
                state.batch = committed;
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'MIGRATION_BATCH_COMMITTED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: committed.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `mig-com-${committed.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'phase20-migration-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        migrationBatchId: committed.id,
                        importedStudentCount: importedStudents,
                    },
                });
                await this.auditLog.record({
                    ctx,
                    action: AuditAction.PLATFORM_ACTION,
                    entityType: 'MigrationBatch',
                    entityId: committed.id,
                    afterMetadata: {
                        status: committed.status,
                        balanced: reconciliation.balanced,
                    },
                });
                return committed;
            },
        });
        return res.response;
    }
    async rollbackBatch(ctx, migrationBatchId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_APPROVE_MIGRATION');
        const state = this.batches.get(migrationBatchId);
        if (!state || state.batch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('MigrationBatch not found in school');
        }
        if (state.batch.status !== MigrationBatchStatus.COMMITTED) {
            throw new MigrationError('Only COMMITTED batches can be rolled back');
        }
        for (const obId of state.openingBalanceRecordIds) {
            await this.finance.rollbackOpeningBalance(ctx, obId);
        }
        for (const row of state.rows) {
            this.committedLegacyRefs.delete(`${ctx.schoolId}::${row.legacyRef}`);
        }
        const rolledBack = {
            ...state.batch,
            status: MigrationBatchStatus.ROLLED_BACK,
            rolledBackAtUtc: new Date().toISOString(),
        };
        state.batch = rolledBack;
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'MIGRATION_BATCH_ROLLED_BACK',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: rolledBack.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `mig-rb-${rolledBack.id}`,
            priority: PriorityClass.CRITICAL,
            producer: 'phase20-migration-service',
            payload: {
                schoolId: ctx.schoolId,
                migrationBatchId: rolledBack.id,
            },
        });
        return rolledBack;
    }
}
//# sourceMappingURL=migration.service.js.map