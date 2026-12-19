export type Phase20PageId =
  | 'MIGRATION_UPLOAD_AND_PREVIEW'
  | 'MIGRATION_RECONCILIATION_REPORT'
  | 'MIGRATION_ROLLBACK_RUNBOOK';

export const PHASE20_UI_PAGES: readonly { id: Phase20PageId; label: string }[] = [
  { id: 'MIGRATION_UPLOAD_AND_PREVIEW', label: 'Legacy Data Upload & Dry-Run Preview' },
  { id: 'MIGRATION_RECONCILIATION_REPORT', label: 'Post-Import Reconciliation Report' },
  { id: 'MIGRATION_ROLLBACK_RUNBOOK', label: 'Migration Batch Rollback & Recovery' },
];
