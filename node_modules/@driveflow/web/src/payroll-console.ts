export type Phase16PageId =
  | 'PAYROLL_BATCHES'
  | 'PAYROLL_BATCH_DETAIL'
  | 'DEDUCTION_PROPOSALS'
  | 'INSTRUCTOR_MY_PAYSLIPS';

export const PHASE16_UI_PAGES: readonly { id: Phase16PageId; label: string }[] = [
  { id: 'PAYROLL_BATCHES', label: 'Payroll Periods & Payable Batches' },
  { id: 'PAYROLL_BATCH_DETAIL', label: 'Batch Calculation & Phase 15 Sync' },
  { id: 'DEDUCTION_PROPOSALS', label: 'Fine & Expense Deduction Proposals' },
  { id: 'INSTRUCTOR_MY_PAYSLIPS', label: 'My Payslips & Payout Statements' },
];
