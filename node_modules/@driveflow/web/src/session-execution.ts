export type Phase10PageId =
  | 'INSTRUCTOR_MOBILE_DASHBOARD'
  | 'PRE_USE_CHECKLIST_AND_PIN'
  | 'LIVE_SESSION_EXECUTION_AND_SOS'
  | 'GROUP_THEORY_ATTENDANCE'
  | 'POST_USE_CHECKLIST_AND_COMPLETION'
  | 'SOS_INCIDENT_CONSOLE'
  | 'STUDENT_READ_ONLY_SESSION_HISTORY';

export const PHASE10_UI_PAGES: readonly { id: Phase10PageId; label: string }[] = [
  { id: 'INSTRUCTOR_MOBILE_DASHBOARD', label: 'Instructor Mobile Dashboard' },
  { id: 'PRE_USE_CHECKLIST_AND_PIN', label: 'Readiness, Pre-Use Checklist & PIN' },
  { id: 'LIVE_SESSION_EXECUTION_AND_SOS', label: 'Live Session Timer & SOS' },
  { id: 'GROUP_THEORY_ATTENDANCE', label: 'Group Theory Attendance' },
  { id: 'POST_USE_CHECKLIST_AND_COMPLETION', label: 'Post-Use Checklist & Completion' },
  { id: 'SOS_INCIDENT_CONSOLE', label: 'SOS Incident Management' },
  { id: 'STUDENT_READ_ONLY_SESSION_HISTORY', label: 'Student Session History' },
];
