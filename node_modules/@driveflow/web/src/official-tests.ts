export type Phase14PageId =
  | 'INTERNAL_ASSESSMENT_CONSOLE'
  | 'OFFICIAL_LL_TEST_QUEUE'
  | 'OFFICIAL_DL_TEST_QUEUE'
  | 'EXTRA_LESSON_RECOMMENDATIONS'
  | 'POST_PASS_WORKFLOW_LOG';

export const PHASE14_UI_PAGES: readonly { id: Phase14PageId; label: string }[] = [
  { id: 'INTERNAL_ASSESSMENT_CONSOLE', label: 'Internal Driving Assessments' },
  { id: 'OFFICIAL_LL_TEST_QUEUE', label: 'Official LL Online Theory Tests' },
  { id: 'OFFICIAL_DL_TEST_QUEUE', label: 'Official DL Practical Tests & Same-Car' },
  { id: 'EXTRA_LESSON_RECOMMENDATIONS', label: 'Arrange Additional Lessons' },
  { id: 'POST_PASS_WORKFLOW_LOG', label: 'Post-Pass Review & Next-Course Triggers' },
];
