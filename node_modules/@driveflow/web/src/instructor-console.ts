export type Phase7PageId =
  | 'INSTRUCTOR_DIRECTORY'
  | 'INSTRUCTOR_PROFILE_TABS'
  | 'SHIFT_CALENDAR'
  | 'LEAVE_AND_URGENT_SICK_CALL'
  | 'HANDOVER_CONSOLE'
  | 'PAYOUT_AGREEMENTS'
  | 'INSTRUCTOR_SELF_VIEW';

export const PHASE7_UI_PAGES: readonly { id: Phase7PageId; label: string }[] = [
  { id: 'INSTRUCTOR_DIRECTORY', label: 'Instructor Directory' },
  { id: 'INSTRUCTOR_PROFILE_TABS', label: 'Instructor Profile & Qualifications' },
  { id: 'SHIFT_CALENDAR', label: 'Shift Calendar' },
  { id: 'LEAVE_AND_URGENT_SICK_CALL', label: 'Leave & Urgent Same-Day Sick Call' },
  { id: 'HANDOVER_CONSOLE', label: 'Student Handover Console' },
  { id: 'PAYOUT_AGREEMENTS', label: 'Payout Agreements & Version History' },
  { id: 'INSTRUCTOR_SELF_VIEW', label: 'Instructor Self-View' },
];
