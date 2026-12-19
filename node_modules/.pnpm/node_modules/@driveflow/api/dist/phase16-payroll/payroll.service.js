import crypto from 'node:crypto';
import { AuditAction, BookingType, DeductionProposalSourceType, DeductionProposalStatus, DisbursementSourceModule, DisbursementStatus, DisbursementType, FineResponsibilityStatus, PayeeType, PaymentMethod, PayrollBatchStatus, PayrollEntryDisbursementStatus, PayrollLineType, PayrollPayeeType, PayoutRateType, PriorityClass, } from '@driveflow/contracts';
import { ForbiddenError } from '../authorization/authorization.service.js';
import { formatMinorToDecimal, parseDecimalToMinor, } from '../phase4-courses/decimal.js';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class PayrollError extends Error {
    constructor(message) {
        super(message);
        this.name = 'PayrollError';
    }
}
export class Phase16PayrollService {
    authz;
    outcomeMatrix;
    payoutAgreements;
    fleetService;
    sessionExecutions;
    financeService;
    idempotency;
    auditLog;
    outbox;
    batches = new Map();
    deductionProposals = new Map();
    claimedWorkRecordIds = new Set();
    batchSeq = new Map();
    constructor(authz, outcomeMatrix, payoutAgreements, fleetService, sessionExecutions, financeService, idempotency, auditLog, outbox) {
        this.authz = authz;
        this.outcomeMatrix = outcomeMatrix;
        this.payoutAgreements = payoutAgreements;
        this.fleetService = fleetService;
        this.sessionExecutions = sessionExecutions;
        this.financeService = financeService;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    async createBatch(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYROLL');
        const seq = (this.batchSeq.get(ctx.schoolId) ?? 0) + 1;
        this.batchSeq.set(ctx.schoolId, seq);
        const batch = {
            id: `pbat_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: input.branchId ?? null,
            batchNumber: `PAY-${String(seq).padStart(6, '0')}`,
            batchType: input.batchType,
            periodStart: input.periodStart,
            periodEnd: input.periodEnd,
            payDate: input.payDate,
            currency: input.currency ?? 'INR',
            status: PayrollBatchStatus.DRAFT,
            grossTotal: '0.00',
            totalAdditions: '0.00',
            totalDeductions: '0.00',
            netPayableTotal: '0.00',
            calculatedById: null,
            calculatedAtUtc: null,
            approvedById: null,
            approvedAtUtc: null,
            closedAtUtc: null,
            notes: input.notes ?? null,
            entries: [],
        };
        this.batches.set(batch.id, batch);
        return batch;
    }
    async calculateInstructorBatch(ctx, batchId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYROLL');
        const batch = this.batches.get(batchId);
        if (!batch || batch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('PayableBatch not found in school');
        }
        if (batch.status !== PayrollBatchStatus.DRAFT &&
            batch.status !== PayrollBatchStatus.CALCULATED) {
            throw new PayrollError('Only DRAFT or CALCULATED batches can be recalculated');
        }
        const workRecords = this.sessionExecutions
            .listWorkRecords(ctx.schoolId)
            .filter((w) => {
            const workDate = w.actualStartAtUtc.slice(0, 10);
            return (workDate >= batch.periodStart &&
                workDate <= batch.periodEnd &&
                (!batch.branchId || w.branchId === batch.branchId) &&
                !this.claimedWorkRecordIds.has(w.workRecordId));
        });
        const byInstructor = new Map();
        for (const w of workRecords) {
            const list = byInstructor.get(w.instructorId) ?? [];
            list.push(w);
            byInstructor.set(w.instructorId, list);
        }
        const now = new Date().toISOString();
        const entries = [];
        let batchGross = 0n;
        let batchAdditions = 0n;
        let batchDeductions = 0n;
        for (const [instructorId, records] of byInstructor.entries()) {
            const entryId = `pent_${crypto.randomUUID()}`;
            const lineItems = [];
            let grossMinor = 0n;
            let latestAgreementId = null;
            let agreementSnapshot = {};
            for (const rec of records) {
                const workDate = rec.actualStartAtUtc.slice(0, 10);
                const agreement = this.payoutAgreements.getVersionForInstructorOnDate(ctx.schoolId, instructorId, workDate) ??
                    this.payoutAgreements.getActiveVersionForInstructor(ctx.schoolId, instructorId);
                if (!agreement) {
                    throw new PayrollError(`No approved Phase 7 InstructorPayoutAgreement for instructor ${instructorId} on ${workDate}`);
                }
                latestAgreementId = agreement.id;
                agreementSnapshot = { versionNumber: agreement.versionNumber, rateRules: agreement.rateRules };
                const matrix = this.outcomeMatrix.getVersion(ctx.schoolId, rec.phase3OutcomeMatrixVersion) ?? this.outcomeMatrix.getActiveVersion(ctx.schoolId);
                const outcomeRule = matrix.rules.find((r) => r.outcomeCode === rec.finalOutcome);
                const payFactorBps = outcomeRule?.instructorPayEligible ? 10000n : 0n;
                const targetRateType = rec.sessionType === BookingType.SIMULATOR_SESSION
                    ? PayoutRateType.PER_SIMULATOR_SESSION
                    : rec.sessionType === BookingType.GROUP_THEORY_SESSION
                        ? PayoutRateType.PER_GROUP_THEORY_SESSION
                        : PayoutRateType.PER_PRACTICAL_LESSON;
                const rateRule = agreement.rateRules.find((r) => r.rateType === targetRateType) ??
                    agreement.rateRules.find((r) => r.rateType === PayoutRateType.HOURLY) ??
                    agreement.rateRules[0];
                const unitRateMinor = rateRule ? parseDecimalToMinor(rateRule.amount) : 0n;
                const amountMinor = (unitRateMinor * payFactorBps) / 10000n;
                grossMinor += amountMinor;
                this.claimedWorkRecordIds.add(rec.workRecordId);
                lineItems.push({
                    id: `pli_${crypto.randomUUID()}`,
                    schoolId: ctx.schoolId,
                    payrollEntryId: entryId,
                    lineType: PayrollLineType.WORK_UNIT,
                    sourceWorkRecordId: rec.workRecordId,
                    sessionOutcome: rec.finalOutcome,
                    quantity: '1.00',
                    unitRate: formatMinorToDecimal(unitRateMinor),
                    amount: formatMinorToDecimal(amountMinor),
                    description: `${rec.sessionType} (${rec.finalOutcome}) on ${workDate}`,
                });
            }
            // Include ONLY explicitly APPROVED deduction proposals (never auto-deduct unapproved fines)
            let deductMinor = 0n;
            for (const prop of this.deductionProposals.values()) {
                if (prop.schoolId === ctx.schoolId &&
                    prop.instructorId === instructorId &&
                    prop.status === DeductionProposalStatus.APPROVED) {
                    const dMinor = parseDecimalToMinor(prop.proposedAmount);
                    deductMinor += dMinor;
                    lineItems.push({
                        id: `pli_${crypto.randomUUID()}`,
                        schoolId: ctx.schoolId,
                        payrollEntryId: entryId,
                        lineType: PayrollLineType.APPROVED_DEDUCTION,
                        sourceWorkRecordId: null,
                        sessionOutcome: null,
                        quantity: '1.00',
                        unitRate: prop.proposedAmount,
                        amount: `-${prop.proposedAmount}`,
                        description: `Approved deduction: ${prop.justification}`,
                    });
                    this.deductionProposals.set(prop.id, {
                        ...prop,
                        status: DeductionProposalStatus.APPLIED,
                        appliedToPayrollEntryId: entryId,
                    });
                }
            }
            const netMinor = grossMinor - deductMinor;
            batchGross += grossMinor;
            batchDeductions += deductMinor;
            entries.push({
                id: entryId,
                schoolId: ctx.schoolId,
                batchId: batch.id,
                payeeType: PayrollPayeeType.INSTRUCTOR,
                payeeId: instructorId,
                payoutAgreementVersionId: latestAgreementId,
                agreementSnapshotJson: agreementSnapshot,
                grossAmount: formatMinorToDecimal(grossMinor),
                additionsAmount: '0.00',
                deductionsAmount: formatMinorToDecimal(deductMinor),
                netPayableAmount: formatMinorToDecimal(netMinor > 0n ? netMinor : 0n),
                disbursementStatus: PayrollEntryDisbursementStatus.NOT_SENT,
                phase15DisbursementId: null,
                phase15BankRef: null,
                settledAtUtc: null,
                failureReason: null,
                payslipStorageKey: null,
                lineItems,
                createdAtUtc: now,
                updatedAtUtc: now,
            });
        }
        const updated = {
            ...batch,
            status: PayrollBatchStatus.CALCULATED,
            grossTotal: formatMinorToDecimal(batchGross),
            totalAdditions: formatMinorToDecimal(batchAdditions),
            totalDeductions: formatMinorToDecimal(batchDeductions),
            netPayableTotal: formatMinorToDecimal(batchGross + batchAdditions - batchDeductions),
            calculatedById: ctx.actor.userId,
            calculatedAtUtc: now,
            entries,
        };
        this.batches.set(updated.id, updated);
        return updated;
    }
    async addManualStaffSalaryEntry(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYROLL');
        const batch = this.batches.get(input.batchId);
        if (!batch || batch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('PayableBatch not found in school');
        }
        if (batch.status !== PayrollBatchStatus.DRAFT &&
            batch.status !== PayrollBatchStatus.CALCULATED) {
            throw new PayrollError('Cannot add staff salary to locked batch');
        }
        const now = new Date().toISOString();
        const entryId = `pent_${crypto.randomUUID()}`;
        const entry = {
            id: entryId,
            schoolId: ctx.schoolId,
            batchId: batch.id,
            payeeType: PayrollPayeeType.STAFF,
            payeeId: input.staffUserId,
            payoutAgreementVersionId: null,
            agreementSnapshotJson: {
                manualStaffSalaryInput: true,
                documentedDependency: 'No dedicated HR/staff-agreement phase yet',
            },
            grossAmount: input.amount,
            additionsAmount: '0.00',
            deductionsAmount: '0.00',
            netPayableAmount: input.amount,
            disbursementStatus: PayrollEntryDisbursementStatus.NOT_SENT,
            phase15DisbursementId: null,
            phase15BankRef: null,
            settledAtUtc: null,
            failureReason: null,
            payslipStorageKey: null,
            lineItems: [
                {
                    id: `pli_${crypto.randomUUID()}`,
                    schoolId: ctx.schoolId,
                    payrollEntryId: entryId,
                    lineType: PayrollLineType.FIXED_SALARY_BASE,
                    sourceWorkRecordId: null,
                    sessionOutcome: null,
                    quantity: '1.00',
                    unitRate: input.amount,
                    amount: input.amount,
                    description: input.description,
                },
            ],
            createdAtUtc: now,
            updatedAtUtc: now,
        };
        const newEntries = [...batch.entries, entry];
        const gross = parseDecimalToMinor(batch.grossTotal) + parseDecimalToMinor(input.amount);
        const net = parseDecimalToMinor(batch.netPayableTotal) +
            parseDecimalToMinor(input.amount);
        const updated = {
            ...batch,
            status: PayrollBatchStatus.CALCULATED,
            grossTotal: formatMinorToDecimal(gross),
            netPayableTotal: formatMinorToDecimal(net),
            entries: newEntries,
        };
        this.batches.set(updated.id, updated);
        return updated;
    }
    async proposeDeduction(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYROLL_ADJUSTMENTS');
        let responsibility = FineResponsibilityStatus.UNKNOWN;
        if (input.sourceType === DeductionProposalSourceType.VEHICLE_FINE) {
            if (!input.sourceRecordId) {
                throw new PayrollError('VEHICLE_FINE deduction requires sourceRecordId');
            }
            const fine = this.fleetService.getFineById(ctx.schoolId, input.sourceRecordId);
            if (!fine) {
                throw new TenantAuthorizationError('Phase 8 VehicleFine not found in school');
            }
            responsibility = fine.responsibilityStatus;
            if (responsibility !== FineResponsibilityStatus.INSTRUCTOR) {
                throw new PayrollError(`Cannot propose deduction: Phase 8 responsibilityStatus is ${responsibility} (must be INSTRUCTOR)`);
            }
        }
        if (input.evidenceDocumentIds.length === 0) {
            throw new PayrollError('Supporting evidenceDocumentIds are mandatory for deduction proposals');
        }
        const proposal = {
            id: `pdp_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: input.branchId,
            instructorId: input.instructorId,
            sourceType: input.sourceType,
            sourceRecordId: input.sourceRecordId ?? null,
            responsibilityStatusSnapshot: responsibility,
            evidenceDocumentIds: [...input.evidenceDocumentIds],
            proposedAmount: input.proposedAmount,
            currency: input.currency ?? 'INR',
            justification: input.justification,
            status: DeductionProposalStatus.PENDING_REVIEW,
            proposedById: ctx.actor.userId,
            reviewedById: null,
            reviewedAtUtc: null,
            appliedToPayrollEntryId: null,
            rejectionReason: null,
        };
        this.deductionProposals.set(proposal.id, proposal);
        await this.outbox.enqueueInTransaction(null, {
            eventType: 'DEDUCTION_PROPOSED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: input.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `pdp-${proposal.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'phase16-payroll-service',
            payload: {
                schoolId: ctx.schoolId,
                proposalId: proposal.id,
                instructorId: proposal.instructorId,
                proposedAmount: proposal.proposedAmount,
            },
        });
        return proposal;
    }
    async reviewDeductionProposal(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_APPROVE_PAYROLL');
        const prop = this.deductionProposals.get(input.proposalId);
        if (!prop || prop.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('PayrollDeductionProposal not found in school');
        }
        if (prop.proposedById === ctx.actor.userId) {
            throw new ForbiddenError('Separation of duties: proposer cannot approve their own deduction proposal');
        }
        const updated = {
            ...prop,
            status: input.approve
                ? DeductionProposalStatus.APPROVED
                : DeductionProposalStatus.REJECTED,
            reviewedById: ctx.actor.userId,
            reviewedAtUtc: new Date().toISOString(),
            rejectionReason: input.approve
                ? null
                : (input.rejectionReason ?? 'Rejected by reviewer'),
        };
        this.deductionProposals.set(updated.id, updated);
        return updated;
    }
    async approveAndHandoffToPhase15(ctx, batchId, idempotencyKey) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_APPROVE_PAYROLL');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase16.approveBatch',
            key: idempotencyKey,
            payload: { batchId },
            handler: async () => {
                const batch = this.batches.get(batchId);
                if (!batch || batch.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('PayableBatch not found in school');
                }
                if (batch.status !== PayrollBatchStatus.CALCULATED) {
                    throw new PayrollError('Only CALCULATED batches can be approved');
                }
                const now = new Date().toISOString();
                const handedOffEntries = [];
                for (const entry of batch.entries) {
                    const payee = await this.financeService.createPayeeReference(ctx, {
                        payeeType: entry.payeeType === PayrollPayeeType.INSTRUCTOR
                            ? PayeeType.INSTRUCTOR
                            : PayeeType.STAFF,
                        externalEntityId: entry.payeeId,
                        displayName: `${entry.payeeType} ${entry.payeeId}`,
                        maskedAccountSummary: 'BANK ****0000',
                    });
                    const disb = await this.financeService.createDisbursement(ctx, {
                        branchId: batch.branchId ?? 'branch-hq',
                        disbursementType: entry.payeeType === PayrollPayeeType.INSTRUCTOR
                            ? DisbursementType.INSTRUCTOR_PAYOUT
                            : DisbursementType.STAFF_SALARY,
                        payeeReferenceId: payee.id,
                        sourceModule: DisbursementSourceModule.PHASE_16_PAYROLL,
                        sourceBatchId: batch.id,
                        sourceRecordId: entry.id,
                        amount: entry.netPayableAmount,
                        currency: batch.currency,
                        paymentMethod: PaymentMethod.BANK_TRANSFER,
                    });
                    handedOffEntries.push({
                        ...entry,
                        disbursementStatus: PayrollEntryDisbursementStatus.PENDING_EXECUTION,
                        phase15DisbursementId: disb.id,
                        payslipStorageKey: `schools/${ctx.schoolId}/payslips/${batch.batchNumber}/${entry.payeeId}.pdf`,
                        updatedAtUtc: now,
                    });
                    await this.outbox.enqueueInTransaction(null, {
                        eventType: 'PAYSLIP_PUBLISHED',
                        schemaVersion: 1,
                        schoolId: ctx.schoolId,
                        branchId: batch.branchId ?? undefined,
                        correlationId: ctx.correlationId,
                        idempotencyKey: `payslip-${entry.id}`,
                        priority: PriorityClass.NORMAL,
                        producer: 'phase16-payroll-service',
                        payload: {
                            schoolId: ctx.schoolId,
                            payrollEntryId: entry.id,
                            payeeId: entry.payeeId,
                        },
                    });
                }
                const approved = {
                    ...batch,
                    status: PayrollBatchStatus.SENT_TO_DISBURSEMENT,
                    approvedById: ctx.actor.userId,
                    approvedAtUtc: now,
                    entries: handedOffEntries,
                };
                this.batches.set(approved.id, approved);
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'PAYABLE_BATCH_APPROVED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: batch.branchId ?? undefined,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `pbat-app-${batch.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'phase16-payroll-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        batchId: approved.id,
                        batchNumber: approved.batchNumber,
                        netPayableTotal: approved.netPayableTotal,
                    },
                });
                await this.auditLog.record({
                    ctx,
                    action: AuditAction.PLATFORM_ACTION,
                    entityType: 'PayableBatch',
                    entityId: approved.id,
                    afterMetadata: {
                        status: approved.status,
                        netPayableTotal: approved.netPayableTotal,
                    },
                });
                return approved;
            },
        });
        return res.response;
    }
    async handlePhase15DisbursementUpdate(ctx, input) {
        assertSchoolContext(ctx);
        const batch = this.batches.get(input.batchId);
        if (!batch || batch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('PayableBatch not found in school');
        }
        const now = new Date().toISOString();
        const entries = batch.entries.map((e) => {
            if (e.id !== input.payrollEntryId)
                return e;
            if (input.status === DisbursementStatus.SETTLED) {
                return {
                    ...e,
                    disbursementStatus: PayrollEntryDisbursementStatus.SETTLED,
                    phase15BankRef: input.bankReference ?? null,
                    settledAtUtc: now,
                    updatedAtUtc: now,
                };
            }
            if (input.status === DisbursementStatus.FAILED) {
                return {
                    ...e,
                    disbursementStatus: PayrollEntryDisbursementStatus.FAILED,
                    failureReason: input.failureReason ?? 'Disbursement failed',
                    updatedAtUtc: now,
                };
            }
            return {
                ...e,
                disbursementStatus: PayrollEntryDisbursementStatus.REVERSED,
                updatedAtUtc: now,
            };
        });
        const allSettled = entries.length > 0 &&
            entries.every((e) => e.disbursementStatus === PayrollEntryDisbursementStatus.SETTLED);
        const anyFailed = entries.some((e) => e.disbursementStatus === PayrollEntryDisbursementStatus.FAILED);
        const updated = {
            ...batch,
            entries,
            status: allSettled
                ? PayrollBatchStatus.CLOSED
                : anyFailed
                    ? PayrollBatchStatus.FAILED_ACTION_REQUIRED
                    : PayrollBatchStatus.PARTIALLY_SETTLED,
            closedAtUtc: allSettled ? now : batch.closedAtUtc,
        };
        this.batches.set(updated.id, updated);
        if (input.status === DisbursementStatus.SETTLED) {
            const settledEntry = entries.find((e) => e.id === input.payrollEntryId);
            if (settledEntry) {
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'PAYOUT_SETTLED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: batch.branchId ?? undefined,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `payout-set-${settledEntry.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'phase16-payroll-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        payrollEntryId: settledEntry.id,
                        payeeId: settledEntry.payeeId,
                        bankReference: settledEntry.phase15BankRef ?? undefined,
                    },
                });
            }
        }
        return updated;
    }
    async addRetroAdjustmentToOpenBatch(ctx, input) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_PAYROLL_ADJUSTMENTS');
        const batch = this.batches.get(input.openBatchId);
        if (!batch || batch.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('PayableBatch not found in school');
        }
        if (batch.status !== PayrollBatchStatus.DRAFT &&
            batch.status !== PayrollBatchStatus.CALCULATED) {
            throw new PayrollError('Retroactive adjustments can only be added to an open DRAFT/CALCULATED batch');
        }
        const now = new Date().toISOString();
        const adjMinor = parseDecimalToMinor(input.amount);
        const existingEntry = batch.entries.find((e) => e.payeeType === input.payeeType && e.payeeId === input.payeeId);
        let newEntries;
        if (existingEntry) {
            const line = {
                id: `pli_${crypto.randomUUID()}`,
                schoolId: ctx.schoolId,
                payrollEntryId: existingEntry.id,
                lineType: PayrollLineType.RETRO_ADJUSTMENT,
                sourceWorkRecordId: null,
                sessionOutcome: null,
                quantity: '1.00',
                unitRate: input.amount,
                amount: input.amount,
                description: input.description,
            };
            const addMinor = parseDecimalToMinor(existingEntry.additionsAmount) + adjMinor;
            const netMinor = parseDecimalToMinor(existingEntry.netPayableAmount) + adjMinor;
            newEntries = batch.entries.map((e) => e.id === existingEntry.id
                ? {
                    ...e,
                    additionsAmount: formatMinorToDecimal(addMinor),
                    netPayableAmount: formatMinorToDecimal(netMinor),
                    lineItems: [...e.lineItems, line],
                    updatedAtUtc: now,
                }
                : e);
        }
        else {
            const entryId = `pent_${crypto.randomUUID()}`;
            newEntries = [
                ...batch.entries,
                {
                    id: entryId,
                    schoolId: ctx.schoolId,
                    batchId: batch.id,
                    payeeType: input.payeeType,
                    payeeId: input.payeeId,
                    payoutAgreementVersionId: null,
                    agreementSnapshotJson: {},
                    grossAmount: '0.00',
                    additionsAmount: input.amount,
                    deductionsAmount: '0.00',
                    netPayableAmount: input.amount,
                    disbursementStatus: PayrollEntryDisbursementStatus.NOT_SENT,
                    phase15DisbursementId: null,
                    phase15BankRef: null,
                    settledAtUtc: null,
                    failureReason: null,
                    payslipStorageKey: null,
                    lineItems: [
                        {
                            id: `pli_${crypto.randomUUID()}`,
                            schoolId: ctx.schoolId,
                            payrollEntryId: entryId,
                            lineType: PayrollLineType.RETRO_ADJUSTMENT,
                            sourceWorkRecordId: null,
                            sessionOutcome: null,
                            quantity: '1.00',
                            unitRate: input.amount,
                            amount: input.amount,
                            description: input.description,
                        },
                    ],
                    createdAtUtc: now,
                    updatedAtUtc: now,
                },
            ];
        }
        const updated = {
            ...batch,
            totalAdditions: formatMinorToDecimal(parseDecimalToMinor(batch.totalAdditions) + adjMinor),
            netPayableTotal: formatMinorToDecimal(parseDecimalToMinor(batch.netPayableTotal) + adjMinor),
            entries: newEntries,
        };
        this.batches.set(updated.id, updated);
        return updated;
    }
    async getMyPayslips(ctx, instructorId) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_VIEW_OWN_PAYSLIP', {
            type: 'INSTRUCTOR',
            data: { ownerUserId: ctx.actor.userId },
        });
        const out = [];
        for (const batch of this.batches.values()) {
            if (batch.schoolId !== ctx.schoolId)
                continue;
            for (const e of batch.entries) {
                if (e.payeeId === instructorId) {
                    out.push(e);
                }
            }
        }
        return out;
    }
}
//# sourceMappingURL=payroll.service.js.map