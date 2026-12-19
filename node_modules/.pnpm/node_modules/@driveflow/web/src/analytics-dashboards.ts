export type Phase18PageId =
  | 'OWNER_OVERVIEW_DASHBOARD'
  | 'BRANCH_OPS_DASHBOARD'
  | 'FINANCE_REVENUE_BREAKDOWN'
  | 'FLEET_RELIABILITY_AND_COST'
  | 'SHARE_THESE_NUMBERS_MODAL';

export const PHASE18_UI_PAGES: readonly { id: Phase18PageId; label: string }[] = [
  { id: 'OWNER_OVERVIEW_DASHBOARD', label: 'Owner / Admin Overview (Today / Week / Month)' },
  { id: 'BRANCH_OPS_DASHBOARD', label: 'Branch Ops, LL/DL Pass Rates & Pipelines' },
  { id: 'FINANCE_REVENUE_BREAKDOWN', label: 'Income Breakdown & Govt Fees Panel' },
  { id: 'FLEET_RELIABILITY_AND_COST', label: 'Running Cost per Vehicle & Repeat Breakdowns' },
  { id: 'SHARE_THESE_NUMBERS_MODAL', label: 'Share These Numbers (Read-Only Snapshot)' },
];
