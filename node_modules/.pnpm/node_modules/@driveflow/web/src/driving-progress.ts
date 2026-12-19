export type Phase11ViewId =
  | 'STUDENT_PROGRESS_DASHBOARD'
  | 'GUARDIAN_PROGRESS_DASHBOARD'
  | 'INSTRUCTOR_QUICK_GLANCE'
  | 'SKILL_CATALOGUE_CONSOLE';

export const PHASE11_UI_VIEWS: readonly { id: Phase11ViewId; label: string }[] = [
  { id: 'STUDENT_PROGRESS_DASHBOARD', label: 'Student Progress Dashboard' },
  { id: 'GUARDIAN_PROGRESS_DASHBOARD', label: 'Guardian / Parent Progress Dashboard' },
  { id: 'INSTRUCTOR_QUICK_GLANCE', label: 'Instructor Quick-Glance View' },
  { id: 'SKILL_CATALOGUE_CONSOLE', label: 'Versioned Skill Catalogue' },
];
