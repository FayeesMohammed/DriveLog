export type Phase15PageId =
  | 'INVOICES_AND_GST_PRINT'
  | 'PAYMENTS_AND_RECEIPTS'
  | 'INSTALMENT_SCHEDULES'
  | 'GOVERNMENT_FEE_REMITTANCE'
  | 'OUTGOING_DISBURSEMENTS'
  | 'REVENUE_BREAKDOWN_REPORT'
  | 'OPENING_BALANCE_MIGRATION';

export const PHASE15_UI_PAGES: readonly { id: Phase15PageId; label: string }[] = [
  { id: 'INVOICES_AND_GST_PRINT', label: 'GST Tax Invoices & Govt Fee Split' },
  { id: 'PAYMENTS_AND_RECEIPTS', label: 'Payments, Receipts & Reconciliation' },
  { id: 'INSTALMENT_SCHEDULES', label: 'Calendar & Milestone Instalments' },
  { id: 'GOVERNMENT_FEE_REMITTANCE', label: 'Government Fee Remittance Ledger' },
  { id: 'OUTGOING_DISBURSEMENTS', label: 'Outgoing Disbursements & Payouts' },
  { id: 'REVENUE_BREAKDOWN_REPORT', label: 'Revenue Breakdown by Category' },
  { id: 'OPENING_BALANCE_MIGRATION', label: 'Opening Balance Migration (Phase 20)' },
];
