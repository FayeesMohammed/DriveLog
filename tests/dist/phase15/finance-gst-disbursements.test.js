import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AccountStatus, BranchRestrictionMode, createMultiSchoolTestFixtures, DisbursementSourceModule, DisbursementStatus, DisbursementType, FakeAssignmentLookupAdapter, FakeGuardianLinkLookupAdapter, GovtFeeRemittanceStatus, GuardianLinkFlag, InstalmentDueType, InstalmentMilestone, InstalmentStatus, InvoiceSourceType, InvoiceStatus, MembershipKind, OpeningBalanceStatus, PayeeType, PaymentMethod, RevenueCategory, SchoolRole, SupplyType, SystemRoleKey, TaxRegime, } from '@driveflow/contracts';
import { AuthorizationService, createInMemoryPhase2Store, EventSchemaRegistry, IdempotencyService, InMemoryAuditLogService, Phase15FinanceService, RolesService, SessionService, TransactionalOutboxService, } from '@driveflow/api';
import { PHASE15_UI_PAGES } from '@driveflow/web';
describe('Phase 15: GST Tax Engine, Govt Fee Remittance, Milestone Instalments, Receipts & Disbursements', () => {
    it('5.1-5.8 GST split, pure-agent govt fee, milestone dueBeforeTest, separate receipts, guardian canMakePayments, disbursements & opening balance', async () => {
        const phase2Store = createInMemoryPhase2Store();
        const audit = new InMemoryAuditLogService();
        const idempotency = new IdempotencyService();
        const outbox = new TransactionalOutboxService(new EventSchemaRegistry(), idempotency, audit);
        const sessions = new SessionService('jwt-sec-15', audit);
        const roles = new RolesService(phase2Store, sessions, audit);
        const fixtures = createMultiSchoolTestFixtures();
        const schoolId = fixtures.schools.schoolA.id;
        const branchId = fixtures.branches.schoolABranch1.id;
        const presetsA = roles.seedSchoolPresets(schoolId);
        phase2Store.memberships.set('mem-a-admin', {
            id: 'mem-a-admin',
            userId: fixtures.contexts.schoolAAdmin.actor.userId,
            schoolId,
            kind: MembershipKind.STAFF,
            role: SchoolRole.SCHOOL_ADMIN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-a-admin',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.ADMIN).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        const guardianLinks = new FakeGuardianLinkLookupAdapter();
        const authz = new AuthorizationService(phase2Store, new FakeAssignmentLookupAdapter(), guardianLinks, audit);
        const finance = new Phase15FinanceService(authz, guardianLinks, idempotency, audit, outbox);
        const ctx = fixtures.contexts.schoolAAdmin;
        // 1. Configure GST TaxProfile
        await finance.configureTaxProfile(ctx, {
            taxRegime: TaxRegime.GST_IN,
            legalName: 'Apex Driving Academy Pvt Ltd',
            gstin: '29ABCDE1234F1Z5',
            pan: 'ABCDE1234F',
            stateCode: 'KA',
            invoicePrefix: 'APEX-INV',
            receiptPrefix: 'APEX-RCP',
        });
        // 2. Issue GST invoice with Course Fee (18% intra-state CGST+SGST) + Pure-Agent Govt Fee (0% GST) + Milestone Instalments
        const inv = await finance.createAndIssueInvoice(ctx, {
            branchId,
            studentId: 'stu-1',
            sourceType: InvoiceSourceType.ENROLLMENT,
            sourceId: 'enr-1',
            currency: 'INR',
            placeOfSupplyStateCode: 'KA',
            isTaxInclusive: false,
            lines: [
                {
                    description: '20-Lesson Car Course',
                    revenueCategory: RevenueCategory.COURSE_FEE,
                    isGovernmentFee: false,
                    dueBeforeTest: true,
                    unitPrice: '10000.00',
                    taxRatePercent: 18,
                },
                {
                    description: 'RTO LL + DL Statutory Fee',
                    revenueCategory: RevenueCategory.GOVT_FEE,
                    isGovernmentFee: true,
                    dueBeforeTest: true,
                    unitPrice: '1500.00',
                },
            ],
            instalments: [
                {
                    label: 'Joining Deposit',
                    amountDue: '6650.00',
                    dueType: InstalmentDueType.MILESTONE,
                    dueMilestone: InstalmentMilestone.ON_ENROLLMENT,
                    isDueBeforeTest: false,
                },
                {
                    label: 'Balance Before DL Test',
                    amountDue: '6650.00',
                    dueType: InstalmentDueType.MILESTONE,
                    dueMilestone: InstalmentMilestone.BEFORE_DL_TEST,
                    isDueBeforeTest: true,
                },
            ],
            idempotencyKey: 'inv-1',
        });
        assert.equal(inv.invoiceNumber, 'APEX-INV-000001');
        assert.equal(inv.subtotalSchoolFees, '10000.00');
        assert.equal(inv.totalTaxAmount, '1800.00');
        assert.equal(inv.totalGovernmentFees, '1500.00');
        assert.equal(inv.grandTotal, '13300.00');
        assert.equal(inv.lineItems[0].taxSnapshot.supplyType, SupplyType.INTRA_STATE);
        assert.equal(inv.lineItems[0].taxSnapshot.cgstAmount, '900.00');
        assert.equal(inv.lineItems[0].taxSnapshot.sgstAmount, '900.00');
        assert.equal(inv.lineItems[1].taxSnapshot.supplyType, SupplyType.PURE_AGENT_GOVT_FEE);
        assert.equal(inv.lineItems[1].taxSnapshot.totalTaxAmount, '0.00');
        const printable = finance.getPrintableGstInvoice(schoolId, inv.id);
        assert.equal(printable.sectionASchoolFees.length, 1);
        assert.equal(printable.sectionBGovernmentFees.length, 1);
        // 3. Before payment -> dueBeforeTest gate is NOT cleared
        const gateBefore = await finance.checkDueBeforeTestEligibility({
            schoolId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
        });
        assert.equal(gateBefore.hasUnpaidDueBeforeTest, true);
        assert.equal(gateBefore.unpaidAmount, '13300.00');
        // 4. Guardian without VIEW_FINANCIALS is blocked; with VIEW_FINANCIALS succeeds with separate Receipt number
        const parentCtx = {
            ...ctx,
            actor: { ...ctx.actor, userId: 'parent-1' },
        };
        phase2Store.memberships.set('mem-parent-1', {
            id: 'mem-parent-1',
            userId: 'parent-1',
            schoolId,
            kind: MembershipKind.GUARDIAN,
            role: SchoolRole.GUARDIAN,
            status: AccountStatus.ACTIVE,
            allBranches: true,
            assignedBranchIds: [],
        });
        phase2Store.userRoles.push({
            membershipId: 'mem-parent-1',
            schoolId,
            roleId: presetsA.get(SystemRoleKey.PARENT).id,
            branchRestrictionMode: BranchRestrictionMode.ALL_BRANCHES,
        });
        guardianLinks.setLinks(schoolId, 'parent-1', [
            { studentId: 'stu-1', enabled: true, flags: [GuardianLinkFlag.VIEW_TRAINING] },
        ]);
        await assert.rejects(() => finance.recordPayment(parentCtx, {
            branchId,
            studentId: 'stu-1',
            payerGuardianId: 'parent-1',
            invoiceId: inv.id,
            amount: '6650.00',
            method: PaymentMethod.UPI,
            idempotencyKey: 'pay-blocked',
        }));
        guardianLinks.setLinks(schoolId, 'parent-1', [
            { studentId: 'stu-1', enabled: true, flags: [GuardianLinkFlag.VIEW_FINANCIALS] },
        ]);
        const p1 = await finance.recordPayment(parentCtx, {
            branchId,
            studentId: 'stu-1',
            payerGuardianId: 'parent-1',
            invoiceId: inv.id,
            amount: '6650.00',
            method: PaymentMethod.UPI,
            idempotencyKey: 'pay-1',
        });
        assert.equal(p1.receipt.receiptNumber, 'APEX-RCP-000001');
        assert.equal(p1.invoice.status, InvoiceStatus.PARTIALLY_PAID);
        assert.equal(p1.invoice.instalments[0].status, InstalmentStatus.PAID);
        const p2 = await finance.recordPayment(ctx, {
            branchId,
            studentId: 'stu-1',
            invoiceId: inv.id,
            amount: '6650.00',
            method: PaymentMethod.CARD,
            idempotencyKey: 'pay-2',
        });
        assert.equal(p2.receipt.receiptNumber, 'APEX-RCP-000002');
        assert.equal(p2.invoice.status, InvoiceStatus.PAID);
        const gateAfter = await finance.checkDueBeforeTestEligibility({
            schoolId,
            studentId: 'stu-1',
            enrollmentId: 'enr-1',
        });
        assert.equal(gateAfter.hasUnpaidDueBeforeTest, false);
        // 5. Remit Government Fee
        const govtLineId = inv.lineItems[1].id;
        const rem = await finance.remitGovernmentFee(ctx, {
            remittanceId: `gfr_${govtLineId}`,
            rtoReceiptRef: 'RTO-RCP-KA01-778',
        });
        assert.equal(rem.status, GovtFeeRemittanceStatus.REMITTED);
        assert.equal(rem.amountRemitted, '1500.00');
        // 6. Outgoing Disbursement (INSTRUCTOR_PAYOUT) + settlement
        const payee = await finance.createPayeeReference(ctx, {
            payeeType: PayeeType.INSTRUCTOR,
            externalEntityId: 'inst-1',
            displayName: 'Ramesh Kumar',
            maskedAccountSummary: 'HDFC ****4321',
        });
        const disb = await finance.createDisbursement(ctx, {
            branchId,
            disbursementType: DisbursementType.INSTRUCTOR_PAYOUT,
            payeeReferenceId: payee.id,
            sourceModule: DisbursementSourceModule.PHASE_16_PAYROLL,
            sourceBatchId: 'batch-1',
            sourceRecordId: 'item-1',
            amount: '8000.00',
            currency: 'INR',
            paymentMethod: PaymentMethod.BANK_TRANSFER,
        });
        const settled = await finance.transitionDisbursementStatus(ctx, {
            disbursementId: disb.id,
            status: DisbursementStatus.SETTLED,
            bankReference: 'UTR-998877',
        });
        assert.equal(settled.status, DisbursementStatus.SETTLED);
        // 7. Revenue Breakdown Report excludes Govt Fees from operating revenue
        const report = await finance.getRevenueBreakdownReport(ctx, branchId);
        assert.equal(report.totalSchoolOperatingRevenue, '10000.00');
        assert.equal(report.totalTaxesCollected, '1800.00');
        assert.equal(report.governmentFeesCollected, '1500.00');
        assert.equal(report.governmentFeesRemitted, '1500.00');
        assert.equal(report.governmentFeesPending, '0.00');
        assert.equal(report.outgoingDisbursementsByType[DisbursementType.INSTRUCTOR_PAYOUT], '8000.00');
        // 8. Opening Balance Migration Preview -> Commit -> Rollback
        const ob = await finance.importOpeningBalance(ctx, {
            branchId,
            migrationBatchId: 'mig-1',
            studentId: 'stu-legacy',
            legacyRef: 'LEG-1001',
            openingReceivableAmount: '2500.00',
            openingGovtFeePendingAmount: '500.00',
            openingAdvanceCreditAmount: '0.00',
            asOfDate: '2026-04-01',
            commit: true,
        });
        assert.equal(ob.status, OpeningBalanceStatus.IMPORTED);
        assert.ok(ob.generatedInvoiceId);
        const rolledBack = await finance.rollbackOpeningBalance(ctx, ob.id);
        assert.equal(rolledBack.status, OpeningBalanceStatus.REVERSED);
        assert.equal(PHASE15_UI_PAGES.length, 7);
    });
});
//# sourceMappingURL=finance-gst-disbursements.test.js.map