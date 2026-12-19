import crypto from 'node:crypto';
import {
  AuditAction,
  CreditNoteDto,
  DisbursementDto,
  DisbursementSourceModule,
  DisbursementStatus,
  DisbursementType,
  DueBeforeTestEligibilityResult,
  GovernmentFeeRemittanceDto,
  GovtFeeRemittanceStatus,
  GuardianLinkFlag,
  IAuditLogService,
  IGuardianLinkLookupPort,
  IIdempotencyService,
  IInvoiceRequestPort,
  IOutboxService,
  IPaymentGateEligibilityPort,
  InstalmentDueType,
  InstalmentMilestone,
  InstalmentScheduleItemDto,
  InstalmentStatus,
  InvoiceDto,
  InvoiceLineItemDto,
  InvoiceSourceType,
  InvoiceStatus,
  OpeningBalanceMigrationRecordDto,
  OpeningBalanceStatus,
  PayeeReferenceDto,
  PayeeType,
  PaymentDto,
  PaymentMethod,
  PaymentStatus,
  PricingSnapshotDto,
  PrintableGstInvoiceDto,
  PriorityClass,
  ReceiptDto,
  RevenueBreakdownReportDto,
  RevenueCategory,
  SchoolOperationContext,
  SupplyType,
  TaxCalculationSnapshotDto,
  TaxProfileDto,
  TaxRegime,
} from '@driveflow/contracts';
import { AuthorizationService, ForbiddenError } from '../authorization/authorization.service.js';
import {
  formatMinorToDecimal,
  parseDecimalToMinor,
} from '../phase4-courses/decimal.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class FinanceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FinanceError';
  }
}

export class Phase15FinanceService
  implements IPaymentGateEligibilityPort, IInvoiceRequestPort
{
  private readonly taxProfiles = new Map<string, TaxProfileDto>();
  private readonly invoices = new Map<string, InvoiceDto>();
  private readonly payments = new Map<string, PaymentDto>();
  private readonly receipts = new Map<string, ReceiptDto>();
  private readonly creditNotes = new Map<string, CreditNoteDto>();
  private readonly remittances = new Map<string, GovernmentFeeRemittanceDto>();
  private readonly payees = new Map<string, PayeeReferenceDto>();
  private readonly disbursements = new Map<string, DisbursementDto>();
  private readonly openingBalances = new Map<string, OpeningBalanceMigrationRecordDto>();
  private readonly invoiceSeq = new Map<string, number>();
  private readonly receiptSeq = new Map<string, number>();
  private readonly creditSeq = new Map<string, number>();
  private readonly disbursementSeq = new Map<string, number>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly guardianLinks: IGuardianLinkLookupPort,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private nextSeq(map: Map<string, number>, schoolId: string): number {
    const next = (map.get(schoolId) ?? 0) + 1;
    map.set(schoolId, next);
    return next;
  }

  async configureTaxProfile(
    ctx: SchoolOperationContext,
    input: {
      branchId?: string | null;
      taxRegime: TaxRegime;
      legalName: string;
      gstin?: string | null;
      pan?: string | null;
      stateCode: string;
      invoicePrefix?: string;
      receiptPrefix?: string;
      creditNotePrefix?: string;
      fiscalYearStartMonth?: number;
    },
  ): Promise<TaxProfileDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_FINANCIAL_CONFIGURATION');

    const key = `${ctx.schoolId}::${input.branchId ?? 'SCHOOL'}`;
    const profile: TaxProfileDto = {
      id: this.taxProfiles.get(key)?.id ?? `taxp_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId ?? null,
      taxRegime: input.taxRegime,
      legalName: input.legalName,
      gstin: input.gstin ?? null,
      pan: input.pan ?? null,
      stateCode: input.stateCode,
      invoicePrefix: input.invoicePrefix ?? 'INV',
      receiptPrefix: input.receiptPrefix ?? 'RCP',
      creditNotePrefix: input.creditNotePrefix ?? 'CN',
      fiscalYearStartMonth: input.fiscalYearStartMonth ?? 4,
      updatedAtUtc: new Date().toISOString(),
    };
    this.taxProfiles.set(key, profile);
    return profile;
  }

  private resolveTaxProfile(schoolId: string, branchId: string): TaxProfileDto {
    return (
      this.taxProfiles.get(`${schoolId}::${branchId}`) ??
      this.taxProfiles.get(`${schoolId}::SCHOOL`) ?? {
        id: 'taxp_default',
        schoolId,
        branchId: null,
        taxRegime: TaxRegime.GST_IN,
        legalName: 'DriveFlow Driving School',
        gstin: null,
        pan: null,
        stateCode: 'KA',
        invoicePrefix: 'INV',
        receiptPrefix: 'RCP',
        creditNotePrefix: 'CN',
        fiscalYearStartMonth: 4,
        updatedAtUtc: new Date().toISOString(),
      }
    );
  }

  private computeLineTax(params: {
    profile: TaxProfileDto;
    isGovernmentFee: boolean;
    taxClassificationCode: string;
    grossMinor: bigint;
    taxRatePercent: number;
    isTaxInclusive: boolean;
    placeOfSupplyStateCode: string;
  }): TaxCalculationSnapshotDto {
    if (params.isGovernmentFee) {
      return {
        taxClassificationCode: params.taxClassificationCode,
        isTaxInclusive: false,
        placeOfSupplyStateCode: params.placeOfSupplyStateCode,
        supplyType: SupplyType.PURE_AGENT_GOVT_FEE,
        taxableBase: '0.00',
        cgstRate: '0',
        cgstAmount: '0.00',
        sgstRate: '0',
        sgstAmount: '0.00',
        igstRate: '0',
        igstAmount: '0.00',
        totalTaxAmount: '0.00',
        lineTotal: formatMinorToDecimal(params.grossMinor),
      };
    }

    if (params.profile.taxRegime === TaxRegime.TAX_EXEMPT || params.taxRatePercent <= 0) {
      return {
        taxClassificationCode: params.taxClassificationCode,
        isTaxInclusive: params.isTaxInclusive,
        placeOfSupplyStateCode: params.placeOfSupplyStateCode,
        supplyType: SupplyType.EXEMPT,
        taxableBase: formatMinorToDecimal(params.grossMinor),
        cgstRate: '0',
        cgstAmount: '0.00',
        sgstRate: '0',
        sgstAmount: '0.00',
        igstRate: '0',
        igstAmount: '0.00',
        totalTaxAmount: '0.00',
        lineTotal: formatMinorToDecimal(params.grossMinor),
      };
    }

    const rateBps = BigInt(Math.round(params.taxRatePercent * 100));
    let taxableMinor: bigint;
    let totalTaxMinor: bigint;

    if (params.isTaxInclusive) {
      taxableMinor = (params.grossMinor * 10000n) / (10000n + rateBps);
      totalTaxMinor = params.grossMinor - taxableMinor;
    } else {
      taxableMinor = params.grossMinor;
      totalTaxMinor = (params.grossMinor * rateBps) / 10000n;
    }

    const intra = params.placeOfSupplyStateCode === params.profile.stateCode;
    const supplyType = intra ? SupplyType.INTRA_STATE : SupplyType.INTER_STATE;
    const cgstMinor = intra ? totalTaxMinor / 2n : 0n;
    const sgstMinor = intra ? totalTaxMinor - cgstMinor : 0n;
    const igstMinor = intra ? 0n : totalTaxMinor;
    const halfRate = (params.taxRatePercent / 2).toString();

    return {
      taxClassificationCode: params.taxClassificationCode,
      isTaxInclusive: params.isTaxInclusive,
      placeOfSupplyStateCode: params.placeOfSupplyStateCode,
      supplyType,
      taxableBase: formatMinorToDecimal(taxableMinor),
      cgstRate: intra ? halfRate : '0',
      cgstAmount: formatMinorToDecimal(cgstMinor),
      sgstRate: intra ? halfRate : '0',
      sgstAmount: formatMinorToDecimal(sgstMinor),
      igstRate: intra ? '0' : params.taxRatePercent.toString(),
      igstAmount: formatMinorToDecimal(igstMinor),
      totalTaxAmount: formatMinorToDecimal(totalTaxMinor),
      lineTotal: formatMinorToDecimal(taxableMinor + totalTaxMinor),
    };
  }

  async requestInvoiceForSnapshot(
    ctx: SchoolOperationContext,
    input: {
      schoolId: string;
      branchId: string;
      studentId: string;
      referenceType: 'ENROLLMENT' | 'PURCHASE';
      referenceId: string;
      snapshot: PricingSnapshotDto;
    },
  ): Promise<{ invoiceId: string }> {
    const invoice = await this.createAndIssueInvoice(ctx, {
      branchId: input.branchId,
      studentId: input.studentId,
      sourceType:
        input.referenceType === 'ENROLLMENT'
          ? InvoiceSourceType.ENROLLMENT
          : InvoiceSourceType.STANDALONE_PURCHASE,
      sourceId: input.referenceId,
      currency: input.snapshot.currency,
      lines: input.snapshot.lineItems.map((li) => ({
        description: li.name,
        revenueCategory: li.isGovernmentFee
          ? RevenueCategory.GOVT_FEE
          : input.referenceType === 'ENROLLMENT'
            ? RevenueCategory.COURSE_FEE
            : RevenueCategory.REFRESHER_LESSON,
        isGovernmentFee: li.isGovernmentFee,
        dueBeforeTest: li.dueBeforeTest,
        quantity: 1,
        unitPrice: li.amount,
        taxClassificationCode: li.taxClassificationCode,
        taxRatePercent: li.isGovernmentFee ? 0 : 18,
      })),
      idempotencyKey: `snap-inv-${input.referenceId}`,
    });
    return { invoiceId: invoice.id };
  }

  async createAndIssueInvoice(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      studentId: string;
      payerGuardianId?: string | null;
      sourceType: InvoiceSourceType;
      sourceId: string;
      currency: string;
      placeOfSupplyStateCode?: string;
      isTaxInclusive?: boolean;
      lines: readonly {
        description: string;
        revenueCategory: RevenueCategory;
        isGovernmentFee: boolean;
        dueBeforeTest: boolean;
        quantity?: number;
        unitPrice: string;
        discountAmount?: string;
        taxClassificationCode?: string;
        taxRatePercent?: number;
      }[];
      instalments?: readonly {
        label: string;
        amountDue: string;
        dueType: InstalmentDueType;
        dueDate?: string | null;
        dueMilestone?: InstalmentMilestone | null;
        isDueBeforeTest?: boolean;
      }[];
      idempotencyKey: string;
    },
  ): Promise<InvoiceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_INVOICES');
    await this.authz.authorize(ctx, 'CAN_ISSUE_INVOICES');

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase15.createAndIssueInvoice',
      key: input.idempotencyKey,
      payload: input,
      handler: async () => {
        const profile = this.resolveTaxProfile(ctx.schoolId, input.branchId);
        const pos = input.placeOfSupplyStateCode ?? profile.stateCode;
        const invoiceId = `inv_${crypto.randomUUID()}`;
        const seq = this.nextSeq(this.invoiceSeq, ctx.schoolId);
        const invoiceNumber = `${profile.invoicePrefix}-${String(seq).padStart(6, '0')}`;

        let schoolSubMinor = 0n;
        let taxMinor = 0n;
        let govtMinor = 0n;

        const lineItems: InvoiceLineItemDto[] = input.lines.map((l) => {
          const qty = l.quantity ?? 1;
          const unitMinor = parseDecimalToMinor(l.unitPrice);
          const discMinor = parseDecimalToMinor(l.discountAmount ?? '0.00');
          const netMinor = unitMinor * BigInt(qty) - discMinor;
          if (netMinor < 0n) {
            throw new FinanceError('Line item net amount cannot be negative');
          }
          const taxSnap = this.computeLineTax({
            profile,
            isGovernmentFee: l.isGovernmentFee,
            taxClassificationCode: l.taxClassificationCode ?? 'SAC-999293',
            grossMinor: netMinor,
            taxRatePercent: l.taxRatePercent ?? (l.isGovernmentFee ? 0 : 18),
            isTaxInclusive: input.isTaxInclusive ?? false,
            placeOfSupplyStateCode: pos,
          });
          const lineTotalMinor = parseDecimalToMinor(taxSnap.lineTotal);
          if (l.isGovernmentFee) {
            govtMinor += lineTotalMinor;
          } else {
            schoolSubMinor += parseDecimalToMinor(taxSnap.taxableBase);
            taxMinor += parseDecimalToMinor(taxSnap.totalTaxAmount);
          }
          return {
            id: `ili_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            invoiceId,
            description: l.description,
            revenueCategory: l.isGovernmentFee
              ? RevenueCategory.GOVT_FEE
              : l.revenueCategory,
            isGovernmentFee: l.isGovernmentFee,
            dueBeforeTest: l.dueBeforeTest,
            quantity: qty,
            unitPrice: l.unitPrice,
            discountAmount: l.discountAmount ?? '0.00',
            taxSnapshot: taxSnap,
            lineTotal: taxSnap.lineTotal,
            amountAllocated: '0.00',
          };
        });

        const grandMinor = schoolSubMinor + taxMinor + govtMinor;
        const instalments: InstalmentScheduleItemDto[] = (
          input.instalments ?? [
            {
              label: 'Full Payment',
              amountDue: formatMinorToDecimal(grandMinor),
              dueType: InstalmentDueType.MILESTONE,
              dueMilestone: InstalmentMilestone.ON_ENROLLMENT,
              isDueBeforeTest: lineItems.some((l) => l.dueBeforeTest),
            },
          ]
        ).map((inst, idx) => ({
          id: `ins_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          invoiceId,
          sequenceNumber: idx + 1,
          label: inst.label,
          amountDue: inst.amountDue,
          amountAllocated: '0.00',
          status: InstalmentStatus.PENDING,
          dueType: inst.dueType,
          dueDate: inst.dueDate ?? null,
          dueMilestone: inst.dueMilestone ?? null,
          isDueBeforeTest:
            inst.isDueBeforeTest ??
            (inst.dueMilestone === InstalmentMilestone.BEFORE_LL_TEST ||
              inst.dueMilestone === InstalmentMilestone.BEFORE_DL_TEST),
        }));

        const now = new Date().toISOString();
        const invoice: InvoiceDto = {
          id: invoiceId,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          invoiceNumber,
          studentId: input.studentId,
          payerGuardianId: input.payerGuardianId ?? null,
          sourceType: input.sourceType,
          sourceId: input.sourceId,
          currency: input.currency,
          subtotalSchoolFees: formatMinorToDecimal(schoolSubMinor),
          totalTaxAmount: formatMinorToDecimal(taxMinor),
          totalGovernmentFees: formatMinorToDecimal(govtMinor),
          grandTotal: formatMinorToDecimal(grandMinor),
          amountPaid: '0.00',
          amountCredited: '0.00',
          balanceDue: formatMinorToDecimal(grandMinor),
          status: InvoiceStatus.ISSUED,
          lineItems,
          instalments,
          createdAtUtc: now,
          updatedAtUtc: now,
        };
        this.invoices.set(invoice.id, invoice);

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'INVOICE_ISSUED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `inv-issued-${invoice.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'phase15-finance-service',
          payload: {
            schoolId: ctx.schoolId,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            studentId: invoice.studentId,
            grandTotal: invoice.grandTotal,
          },
        });

        return invoice;
      },
    });
    return res.response;
  }

  getPrintableGstInvoice(
    schoolId: string,
    invoiceId: string,
  ): PrintableGstInvoiceDto {
    const inv = this.invoices.get(invoiceId);
    if (!inv || inv.schoolId !== schoolId) {
      throw new TenantAuthorizationError('Invoice not found in school');
    }
    const profile = this.resolveTaxProfile(schoolId, inv.branchId);
    return {
      invoiceNumber: inv.invoiceNumber,
      schoolLegalName: profile.legalName,
      gstin: profile.gstin,
      pan: profile.pan,
      currency: inv.currency,
      sectionASchoolFees: inv.lineItems.filter((l) => !l.isGovernmentFee),
      sectionBGovernmentFees: inv.lineItems.filter((l) => l.isGovernmentFee),
      subtotalSchoolFees: inv.subtotalSchoolFees,
      totalTaxAmount: inv.totalTaxAmount,
      totalGovernmentFees: inv.totalGovernmentFees,
      grandTotal: inv.grandTotal,
    };
  }

  async recordPayment(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      studentId: string;
      payerGuardianId?: string | null;
      invoiceId: string;
      amount: string;
      method: PaymentMethod;
      externalTransactionRef?: string | null;
      allocations?: readonly {
        lineItemId?: string;
        instalmentId?: string;
        amount: string;
      }[];
      idempotencyKey: string;
    },
  ): Promise<{ payment: PaymentDto; receipt: ReceiptDto; invoice: InvoiceDto }> {
    assertSchoolContext(ctx);
    if (input.payerGuardianId) {
      const links = await this.guardianLinks.getLinkedStudents({
        schoolId: ctx.schoolId,
        guardianUserId: input.payerGuardianId,
      });
      const link = links.find((l) => l.studentId === input.studentId);
      if (!link || !link.flags.includes(GuardianLinkFlag.VIEW_FINANCIALS)) {
        throw new ForbiddenError(
          'Guardian lacks Phase 6 canMakePayments / VIEW_FINANCIALS authorization for this student',
        );
      }
      await this.authz.authorize(ctx, 'CAN_MAKE_OWN_PAYMENTS', {
        type: 'STUDENT',
        data: { studentId: input.studentId },
      });
    } else {
      await this.authz.authorize(ctx, 'CAN_COLLECT_PAYMENTS');
    }

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase15.recordPayment',
      key: input.idempotencyKey,
      payload: input,
      handler: async () => {
        const inv = this.invoices.get(input.invoiceId);
        if (!inv || inv.schoolId !== ctx.schoolId) {
          throw new TenantAuthorizationError('Invoice not found in school');
        }
        if (inv.status === InvoiceStatus.VOID) {
          throw new FinanceError('Cannot record payment against a VOID invoice');
        }

        const payMinor = parseDecimalToMinor(input.amount);
        if (payMinor <= 0n) {
          throw new FinanceError('Payment amount must be positive');
        }

        const profile = this.resolveTaxProfile(ctx.schoolId, input.branchId);
        const rSeq = this.nextSeq(this.receiptSeq, ctx.schoolId);
        const receiptNumber = `${profile.receiptPrefix}-${String(rSeq).padStart(6, '0')}`;
        const now = new Date().toISOString();

        const payment: PaymentDto = {
          id: `pay_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          studentId: input.studentId,
          payerGuardianId: input.payerGuardianId ?? null,
          amount: input.amount,
          currency: inv.currency,
          method: input.method,
          externalTransactionRef: input.externalTransactionRef ?? null,
          receivedAtUtc: now,
          status: PaymentStatus.CONFIRMED,
          reconciledAtUtc: null,
          recordedById: ctx.actor.userId,
        };
        this.payments.set(payment.id, payment);

        const receipt: ReceiptDto = {
          id: `rcp_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          receiptNumber,
          paymentId: payment.id,
          issuedAtUtc: now,
          pdfStorageKey: `schools/${ctx.schoolId}/receipts/${receiptNumber}.pdf`,
          voidedAtUtc: null,
        };
        this.receipts.set(receipt.id, receipt);

        // Allocate across line items & instalments
        let remainingForLines = payMinor;
        const updatedLines = inv.lineItems.map((li) => {
          const explicit = input.allocations?.find((a) => a.lineItemId === li.id);
          const lineTotal = parseDecimalToMinor(li.lineTotal);
          const already = parseDecimalToMinor(li.amountAllocated);
          const owed = lineTotal - already;
          let add = 0n;
          if (explicit) {
            add = parseDecimalToMinor(explicit.amount);
          } else if (!input.allocations && remainingForLines > 0n && owed > 0n) {
            add = remainingForLines >= owed ? owed : remainingForLines;
            remainingForLines -= add;
          }
          const newAlloc = already + add;
          if (li.isGovernmentFee && add > 0n) {
            const remId = `gfr_${li.id}`;
            const existingRem = this.remittances.get(remId);
            const collected =
              parseDecimalToMinor(existingRem?.amountCollected ?? '0.00') + add;
            this.remittances.set(remId, {
              id: remId,
              schoolId: ctx.schoolId,
              branchId: inv.branchId,
              invoiceLineItemId: li.id,
              studentId: inv.studentId,
              licenceApplicationId: null,
              feeLabel: li.description,
              amountCollected: formatMinorToDecimal(collected),
              amountRemitted: existingRem?.amountRemitted ?? '0.00',
              rtoReceiptRef: existingRem?.rtoReceiptRef ?? null,
              remittedAtUtc: existingRem?.remittedAtUtc ?? null,
              status:
                existingRem?.status ??
                GovtFeeRemittanceStatus.COLLECTED_PENDING_REMITTANCE,
            });
          }
          return {
            ...li,
            amountAllocated: formatMinorToDecimal(newAlloc),
          };
        });

        let remainingForInst = payMinor;
        const updatedInstalments = inv.instalments.map((ins) => {
          const explicit = input.allocations?.find(
            (a) => a.instalmentId === ins.id,
          );
          const due = parseDecimalToMinor(ins.amountDue);
          const already = parseDecimalToMinor(ins.amountAllocated);
          const owed = due - already;
          let add = 0n;
          if (explicit) {
            add = parseDecimalToMinor(explicit.amount);
          } else if (!input.allocations && remainingForInst > 0n && owed > 0n) {
            add = remainingForInst >= owed ? owed : remainingForInst;
            remainingForInst -= add;
          }
          const newAlloc = already + add;
          return {
            ...ins,
            amountAllocated: formatMinorToDecimal(newAlloc),
            status:
              newAlloc >= due
                ? InstalmentStatus.PAID
                : newAlloc > 0n
                  ? InstalmentStatus.PARTIALLY_PAID
                  : InstalmentStatus.PENDING,
          };
        });

        const totalPaidMinor = parseDecimalToMinor(inv.amountPaid) + payMinor;
        const grandMinor = parseDecimalToMinor(inv.grandTotal);
        const credMinor = parseDecimalToMinor(inv.amountCredited);
        const balMinor = grandMinor - totalPaidMinor - credMinor;
        const updatedInvoice: InvoiceDto = {
          ...inv,
          amountPaid: formatMinorToDecimal(totalPaidMinor),
          balanceDue: formatMinorToDecimal(balMinor > 0n ? balMinor : 0n),
          status:
            balMinor <= 0n ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID,
          lineItems: updatedLines,
          instalments: updatedInstalments,
          updatedAtUtc: now,
        };
        this.invoices.set(updatedInvoice.id, updatedInvoice);

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'PAYMENT_ALLOCATED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: input.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `pay-alloc-${payment.id}`,
          priority: PriorityClass.NORMAL,
          producer: 'phase15-finance-service',
          payload: {
            schoolId: ctx.schoolId,
            paymentId: payment.id,
            receiptNumber: receipt.receiptNumber,
            studentId: payment.studentId,
            amount: payment.amount,
          },
        });

        const gate = await this.checkDueBeforeTestEligibility({
          schoolId: ctx.schoolId,
          studentId: input.studentId,
          enrollmentId: null,
        });
        if (!gate.hasUnpaidDueBeforeTest) {
          await this.outbox.enqueueInTransaction(null, {
            eventType: 'PAYMENT_GATE_CLEARED',
            schemaVersion: 1,
            schoolId: ctx.schoolId,
            branchId: input.branchId,
            correlationId: ctx.correlationId,
            idempotencyKey: `gate-clr-${payment.id}`,
            priority: PriorityClass.NORMAL,
            producer: 'phase15-finance-service',
            payload: { schoolId: ctx.schoolId, studentId: input.studentId },
          });
        }

        return { payment, receipt, invoice: updatedInvoice };
      },
    });
    return res.response;
  }

  async checkDueBeforeTestEligibility(params: {
    schoolId: string;
    studentId: string;
    enrollmentId: string | null;
  }): Promise<DueBeforeTestEligibilityResult> {
    const studentInvoices = [...this.invoices.values()].filter(
      (i) =>
        i.schoolId === params.schoolId &&
        i.studentId === params.studentId &&
        i.status !== InvoiceStatus.VOID,
    );

    let unpaidMinor = 0n;
    let currency = 'INR';
    for (const inv of studentInvoices) {
      currency = inv.currency;
      for (const li of inv.lineItems) {
        if (li.dueBeforeTest) {
          const diff =
            parseDecimalToMinor(li.lineTotal) -
            parseDecimalToMinor(li.amountAllocated);
          if (diff > 0n) unpaidMinor += diff;
        }
      }
      if (!inv.lineItems.some((l) => l.dueBeforeTest)) {
        for (const ins of inv.instalments) {
          if (ins.isDueBeforeTest) {
            const diff =
              parseDecimalToMinor(ins.amountDue) -
              parseDecimalToMinor(ins.amountAllocated);
            if (diff > 0n) unpaidMinor += diff;
          }
        }
      }
    }

    return {
      hasUnpaidDueBeforeTest: unpaidMinor > 0n,
      unpaidAmount: formatMinorToDecimal(unpaidMinor),
      currency,
    };
  }

  async remitGovernmentFee(
    ctx: SchoolOperationContext,
    input: {
      remittanceId: string;
      rtoReceiptRef: string;
      licenceApplicationId?: string | null;
    },
  ): Promise<GovernmentFeeRemittanceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_REMIT_GOVERNMENT_FEES');

    const rem = this.remittances.get(input.remittanceId);
    if (!rem || rem.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError(
        'GovernmentFeeRemittance not found in school',
      );
    }

    const updated: GovernmentFeeRemittanceDto = {
      ...rem,
      amountRemitted: rem.amountCollected,
      rtoReceiptRef: input.rtoReceiptRef,
      licenceApplicationId:
        input.licenceApplicationId ?? rem.licenceApplicationId,
      remittedAtUtc: new Date().toISOString(),
      status: GovtFeeRemittanceStatus.REMITTED,
    };
    this.remittances.set(updated.id, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'GOVERNMENT_FEE_REMITTED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: updated.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `gfr-rem-${updated.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'phase15-finance-service',
      payload: {
        schoolId: ctx.schoolId,
        remittanceId: updated.id,
        rtoReceiptRef: input.rtoReceiptRef,
      },
    });

    return updated;
  }

  async issueCreditNote(
    ctx: SchoolOperationContext,
    input: {
      invoiceId: string;
      reason: string;
      schoolFeeAdjustment: string;
      govtFeeAdjustment: string;
    },
  ): Promise<CreditNoteDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_ISSUE_CREDIT_NOTES');

    const inv = this.invoices.get(input.invoiceId);
    if (!inv || inv.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Invoice not found in school');
    }
    const profile = this.resolveTaxProfile(ctx.schoolId, inv.branchId);
    const seq = this.nextSeq(this.creditSeq, ctx.schoolId);
    const totalMinor =
      parseDecimalToMinor(input.schoolFeeAdjustment) +
      parseDecimalToMinor(input.govtFeeAdjustment);

    const cn: CreditNoteDto = {
      id: `cn_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      creditNoteNumber: `${profile.creditNotePrefix}-${String(seq).padStart(6, '0')}`,
      invoiceId: inv.id,
      reason: input.reason,
      schoolFeeAdjustment: input.schoolFeeAdjustment,
      govtFeeAdjustment: input.govtFeeAdjustment,
      totalCredit: formatMinorToDecimal(totalMinor),
      approvedById: ctx.actor.userId,
      issuedAtUtc: new Date().toISOString(),
    };
    this.creditNotes.set(cn.id, cn);

    const newCred = parseDecimalToMinor(inv.amountCredited) + totalMinor;
    const newBal =
      parseDecimalToMinor(inv.grandTotal) -
      parseDecimalToMinor(inv.amountPaid) -
      newCred;
    this.invoices.set(inv.id, {
      ...inv,
      amountCredited: formatMinorToDecimal(newCred),
      balanceDue: formatMinorToDecimal(newBal > 0n ? newBal : 0n),
      updatedAtUtc: new Date().toISOString(),
    });
    return cn;
  }

  async createPayeeReference(
    ctx: SchoolOperationContext,
    input: {
      payeeType: PayeeType;
      externalEntityId: string;
      displayName: string;
      maskedAccountSummary: string;
    },
  ): Promise<PayeeReferenceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_OUTGOING_PAYMENTS');
    const payee: PayeeReferenceDto = {
      id: `paye_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      payeeType: input.payeeType,
      externalEntityId: input.externalEntityId,
      displayName: input.displayName,
      maskedAccountSummary: input.maskedAccountSummary,
    };
    this.payees.set(payee.id, payee);
    return payee;
  }

  async createDisbursement(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      disbursementType: DisbursementType;
      payeeReferenceId: string;
      sourceModule: DisbursementSourceModule;
      sourceBatchId?: string | null;
      sourceRecordId?: string | null;
      vehicleId?: string | null;
      amount: string;
      currency: string;
      paymentMethod: PaymentMethod;
    },
  ): Promise<DisbursementDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_OUTGOING_PAYMENTS');

    const payee = this.payees.get(input.payeeReferenceId);
    if (!payee || payee.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('PayeeReference not found in school');
    }

    const seq = this.nextSeq(this.disbursementSeq, ctx.schoolId);
    const now = new Date().toISOString();
    const disb: DisbursementDto = {
      id: `dsb_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      disbursementNumber: `DSB-${String(seq).padStart(6, '0')}`,
      disbursementType: input.disbursementType,
      payeeReferenceId: input.payeeReferenceId,
      sourceModule: input.sourceModule,
      sourceBatchId: input.sourceBatchId ?? null,
      sourceRecordId: input.sourceRecordId ?? null,
      vehicleId: input.vehicleId ?? null,
      amount: input.amount,
      currency: input.currency,
      paymentMethod: input.paymentMethod,
      bankReference: null,
      initiatedAtUtc: now,
      settledAtUtc: null,
      failedAtUtc: null,
      failureReason: null,
      reversedAtUtc: null,
      status: DisbursementStatus.PENDING_EXECUTION,
      approvedById: null,
      executedById: null,
      createdAtUtc: now,
      updatedAtUtc: now,
    };
    this.disbursements.set(disb.id, disb);
    return disb;
  }

  async transitionDisbursementStatus(
    ctx: SchoolOperationContext,
    input: {
      disbursementId: string;
      status:
        | DisbursementStatus.SETTLED
        | DisbursementStatus.FAILED
        | DisbursementStatus.REVERSED;
      bankReference?: string | null;
      failureReason?: string | null;
    },
  ): Promise<DisbursementDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_APPROVE_OUTGOING_PAYMENTS');

    const existing = this.disbursements.get(input.disbursementId);
    if (!existing || existing.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Disbursement not found in school');
    }

    const now = new Date().toISOString();
    const updated: DisbursementDto = {
      ...existing,
      status: input.status,
      bankReference: input.bankReference ?? existing.bankReference,
      settledAtUtc:
        input.status === DisbursementStatus.SETTLED ? now : existing.settledAtUtc,
      failedAtUtc:
        input.status === DisbursementStatus.FAILED ? now : existing.failedAtUtc,
      failureReason:
        input.status === DisbursementStatus.FAILED
          ? (input.failureReason ?? 'Bank transfer failed')
          : existing.failureReason,
      reversedAtUtc:
        input.status === DisbursementStatus.REVERSED
          ? now
          : existing.reversedAtUtc,
      approvedById: existing.approvedById ?? ctx.actor.userId,
      executedById: ctx.actor.userId,
      updatedAtUtc: now,
    };
    this.disbursements.set(updated.id, updated);

    if (input.status === DisbursementStatus.SETTLED) {
      await this.outbox.enqueueInTransaction(null, {
        eventType: 'DISBURSEMENT_SETTLED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: updated.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `dsb-settle-${updated.id}`,
        priority: PriorityClass.NORMAL,
        producer: 'phase15-finance-service',
        payload: {
          schoolId: ctx.schoolId,
          disbursementId: updated.id,
          sourceBatchId: updated.sourceBatchId ?? undefined,
          sourceRecordId: updated.sourceRecordId ?? undefined,
        },
      });
    } else if (input.status === DisbursementStatus.FAILED) {
      await this.outbox.enqueueInTransaction(null, {
        eventType: 'DISBURSEMENT_FAILED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: updated.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `dsb-fail-${updated.id}`,
        priority: PriorityClass.CRITICAL,
        producer: 'phase15-finance-service',
        payload: {
          schoolId: ctx.schoolId,
          disbursementId: updated.id,
          failureReason: updated.failureReason ?? 'Failed',
        },
      });
    } else if (input.status === DisbursementStatus.REVERSED) {
      await this.outbox.enqueueInTransaction(null, {
        eventType: 'DISBURSEMENT_REVERSED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: updated.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `dsb-rev-${updated.id}`,
        priority: PriorityClass.CRITICAL,
        producer: 'phase15-finance-service',
        payload: {
          schoolId: ctx.schoolId,
          disbursementId: updated.id,
        },
      });
    }

    return updated;
  }

  async getRevenueBreakdownReport(
    ctx: SchoolOperationContext,
    branchId?: string | null,
  ): Promise<RevenueBreakdownReportDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_FINANCIAL_REPORTS');

    const byCategoryMinor: Record<RevenueCategory, bigint> = {
      [RevenueCategory.COURSE_FEE]: 0n,
      [RevenueCategory.EXTRA_LESSON]: 0n,
      [RevenueCategory.LICENCE_SERVICE]: 0n,
      [RevenueCategory.REFRESHER_LESSON]: 0n,
      [RevenueCategory.TRIAL_LESSON]: 0n,
      [RevenueCategory.ADD_ON]: 0n,
      [RevenueCategory.GOVT_FEE]: 0n,
    };

    let taxesMinor = 0n;
    let currency = 'INR';

    for (const inv of this.invoices.values()) {
      if (
        inv.schoolId !== ctx.schoolId ||
        inv.status === InvoiceStatus.VOID ||
        inv.sourceType === InvoiceSourceType.MIGRATION_OPENING_BALANCE ||
        (branchId && inv.branchId !== branchId)
      ) {
        continue;
      }
      currency = inv.currency;
      for (const li of inv.lineItems) {
        if (li.isGovernmentFee) {
          byCategoryMinor[RevenueCategory.GOVT_FEE] += parseDecimalToMinor(
            li.lineTotal,
          );
        } else {
          byCategoryMinor[li.revenueCategory] += parseDecimalToMinor(
            li.taxSnapshot.taxableBase,
          );
          taxesMinor += parseDecimalToMinor(li.taxSnapshot.totalTaxAmount);
        }
      }
    }

    let govtCollectedMinor = 0n;
    let govtRemittedMinor = 0n;
    for (const rem of this.remittances.values()) {
      if (
        rem.schoolId === ctx.schoolId &&
        (!branchId || rem.branchId === branchId)
      ) {
        govtCollectedMinor += parseDecimalToMinor(rem.amountCollected);
        govtRemittedMinor += parseDecimalToMinor(rem.amountRemitted);
      }
    }

    const disbMinor: Record<DisbursementType, bigint> = {
      [DisbursementType.INSTRUCTOR_PAYOUT]: 0n,
      [DisbursementType.STAFF_SALARY]: 0n,
      [DisbursementType.VEHICLE_FINE]: 0n,
      [DisbursementType.VEHICLE_EXPENSE]: 0n,
      [DisbursementType.SUPPLIER_PAYMENT]: 0n,
      [DisbursementType.REFUND]: 0n,
    };
    for (const d of this.disbursements.values()) {
      if (
        d.schoolId === ctx.schoolId &&
        d.status === DisbursementStatus.SETTLED &&
        (!branchId || d.branchId === branchId)
      ) {
        disbMinor[d.disbursementType] += parseDecimalToMinor(d.amount);
      }
    }

    const operatingMinor =
      byCategoryMinor[RevenueCategory.COURSE_FEE] +
      byCategoryMinor[RevenueCategory.EXTRA_LESSON] +
      byCategoryMinor[RevenueCategory.LICENCE_SERVICE] +
      byCategoryMinor[RevenueCategory.REFRESHER_LESSON] +
      byCategoryMinor[RevenueCategory.TRIAL_LESSON] +
      byCategoryMinor[RevenueCategory.ADD_ON];

    return {
      schoolId: ctx.schoolId,
      branchId: branchId ?? null,
      currency,
      byCategory: {
        [RevenueCategory.COURSE_FEE]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.COURSE_FEE],
        ),
        [RevenueCategory.EXTRA_LESSON]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.EXTRA_LESSON],
        ),
        [RevenueCategory.LICENCE_SERVICE]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.LICENCE_SERVICE],
        ),
        [RevenueCategory.REFRESHER_LESSON]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.REFRESHER_LESSON],
        ),
        [RevenueCategory.TRIAL_LESSON]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.TRIAL_LESSON],
        ),
        [RevenueCategory.ADD_ON]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.ADD_ON],
        ),
        [RevenueCategory.GOVT_FEE]: formatMinorToDecimal(
          byCategoryMinor[RevenueCategory.GOVT_FEE],
        ),
      },
      totalSchoolOperatingRevenue: formatMinorToDecimal(operatingMinor),
      totalTaxesCollected: formatMinorToDecimal(taxesMinor),
      governmentFeesCollected: formatMinorToDecimal(govtCollectedMinor),
      governmentFeesRemitted: formatMinorToDecimal(govtRemittedMinor),
      governmentFeesPending: formatMinorToDecimal(
        govtCollectedMinor - govtRemittedMinor,
      ),
      outgoingDisbursementsByType: {
        [DisbursementType.INSTRUCTOR_PAYOUT]: formatMinorToDecimal(
          disbMinor[DisbursementType.INSTRUCTOR_PAYOUT],
        ),
        [DisbursementType.STAFF_SALARY]: formatMinorToDecimal(
          disbMinor[DisbursementType.STAFF_SALARY],
        ),
        [DisbursementType.VEHICLE_FINE]: formatMinorToDecimal(
          disbMinor[DisbursementType.VEHICLE_FINE],
        ),
        [DisbursementType.VEHICLE_EXPENSE]: formatMinorToDecimal(
          disbMinor[DisbursementType.VEHICLE_EXPENSE],
        ),
        [DisbursementType.SUPPLIER_PAYMENT]: formatMinorToDecimal(
          disbMinor[DisbursementType.SUPPLIER_PAYMENT],
        ),
        [DisbursementType.REFUND]: formatMinorToDecimal(
          disbMinor[DisbursementType.REFUND],
        ),
      },
    };
  }

  async importOpeningBalance(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      migrationBatchId: string;
      studentId: string;
      legacyRef: string;
      openingReceivableAmount: string;
      openingGovtFeePendingAmount: string;
      openingAdvanceCreditAmount: string;
      asOfDate: string;
      commit: boolean;
    },
  ): Promise<OpeningBalanceMigrationRecordDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(
      ctx,
      input.commit
        ? 'CAN_APPROVE_OPENING_BALANCES'
        : 'CAN_MANAGE_OPENING_BALANCES',
    );

    const dup = [...this.openingBalances.values()].find(
      (r) =>
        r.schoolId === ctx.schoolId &&
        r.legacyRef === input.legacyRef &&
        r.status === OpeningBalanceStatus.IMPORTED,
    );
    if (dup) {
      throw new FinanceError(
        `Duplicate legacyRef ${input.legacyRef} already imported`,
      );
    }

    let generatedInvoiceId: string | null = null;
    if (input.commit) {
      const recMinor = parseDecimalToMinor(input.openingReceivableAmount);
      const govtMinor = parseDecimalToMinor(input.openingGovtFeePendingAmount);
      if (recMinor > 0n || govtMinor > 0n) {
        const lines = [];
        if (recMinor > 0n) {
          lines.push({
            description: `Opening Receivable (${input.legacyRef})`,
            revenueCategory: RevenueCategory.COURSE_FEE,
            isGovernmentFee: false,
            dueBeforeTest: true,
            unitPrice: input.openingReceivableAmount,
            taxRatePercent: 0,
          });
        }
        if (govtMinor > 0n) {
          lines.push({
            description: `Opening Pending Govt Fee (${input.legacyRef})`,
            revenueCategory: RevenueCategory.GOVT_FEE,
            isGovernmentFee: true,
            dueBeforeTest: true,
            unitPrice: input.openingGovtFeePendingAmount,
            taxRatePercent: 0,
          });
        }
        const inv = await this.createAndIssueInvoice(ctx, {
          branchId: input.branchId,
          studentId: input.studentId,
          sourceType: InvoiceSourceType.MIGRATION_OPENING_BALANCE,
          sourceId: input.migrationBatchId,
          currency: 'INR',
          lines,
          idempotencyKey: `ob-inv-${input.migrationBatchId}-${input.legacyRef}`,
        });
        generatedInvoiceId = inv.id;
      }
    }

    const record: OpeningBalanceMigrationRecordDto = {
      id: `obm_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      migrationBatchId: input.migrationBatchId,
      studentId: input.studentId,
      legacyRef: input.legacyRef,
      openingReceivableAmount: input.openingReceivableAmount,
      openingGovtFeePendingAmount: input.openingGovtFeePendingAmount,
      openingAdvanceCreditAmount: input.openingAdvanceCreditAmount,
      asOfDate: input.asOfDate,
      generatedInvoiceId,
      status: input.commit
        ? OpeningBalanceStatus.IMPORTED
        : OpeningBalanceStatus.PREVIEW,
    };
    this.openingBalances.set(record.id, record);
    return record;
  }

  async rollbackOpeningBalance(
    ctx: SchoolOperationContext,
    recordId: string,
  ): Promise<OpeningBalanceMigrationRecordDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_APPROVE_OPENING_BALANCES');

    const rec = this.openingBalances.get(recordId);
    if (!rec || rec.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError(
        'OpeningBalanceMigrationRecord not found in school',
      );
    }
    if (rec.generatedInvoiceId) {
      const inv = this.invoices.get(rec.generatedInvoiceId);
      if (inv) {
        this.invoices.set(inv.id, {
          ...inv,
          status: InvoiceStatus.VOID,
          updatedAtUtc: new Date().toISOString(),
        });
      }
    }
    const updated: OpeningBalanceMigrationRecordDto = {
      ...rec,
      status: OpeningBalanceStatus.REVERSED,
    };
    this.openingBalances.set(updated.id, updated);
    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'OpeningBalanceMigrationRecord',
      entityId: updated.id,
      afterMetadata: { status: updated.status },
    });
    return updated;
  }

  listDisbursements(schoolId: string): DisbursementDto[] {
    return [...this.disbursements.values()].filter((d) => d.schoolId === schoolId);
  }
}
