export type Phase6PageId =
  | 'STUDENT_DIRECTORY'
  | 'STUDENT_PROFILE'
  | 'GUARDIANS_AND_CONSENT'
  | 'DOCUMENTS_AND_VERIFICATION';

export const PHASE6_UI_PAGES: readonly { id: Phase6PageId; label: string }[] = [
  { id: 'STUDENT_DIRECTORY', label: 'Student Directory' },
  { id: 'STUDENT_PROFILE', label: 'Student Profile & Preferences' },
  { id: 'GUARDIANS_AND_CONSENT', label: 'Guardians & Minor Consent' },
  { id: 'DOCUMENTS_AND_VERIFICATION', label: 'Documents & Verification' },
];
