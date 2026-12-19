export type Phase13PageId =
  | 'LL_PIPELINE_BOARD'
  | 'DL_PIPELINE_BOARD'
  | 'LL_VALIDITY_AND_WAIT_QUEUES'
  | 'LICENCE_APPLICATION_DETAIL';

export const PHASE13_UI_PAGES: readonly { id: Phase13PageId; label: string }[] = [
  { id: 'LL_PIPELINE_BOARD', label: 'Learner Licence (LL) Pipeline' },
  { id: 'DL_PIPELINE_BOARD', label: 'Driving Licence (DL) Pipeline' },
  { id: 'LL_VALIDITY_AND_WAIT_QUEUES', label: 'LL Expiry & 30-Day Wait Queues' },
  { id: 'LICENCE_APPLICATION_DETAIL', label: 'Application Docs, RTO & History' },
];
