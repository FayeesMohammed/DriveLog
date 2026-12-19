export type Phase12PageId =
  | 'THEORY_SYLLABUS_BUILDER'
  | 'QUESTION_BANK_MANAGER'
  | 'MOBILE_MOCK_TEST_RUNNER'
  | 'MOCK_TEST_RESULTS_AND_REVISION'
  | 'THEORY_READY_LEARNERS_QUEUE';

export const PHASE12_UI_PAGES: readonly { id: Phase12PageId; label: string }[] = [
  { id: 'THEORY_SYLLABUS_BUILDER', label: 'Theory Syllabus & Content Versioning' },
  { id: 'QUESTION_BANK_MANAGER', label: 'Multilingual Question Bank' },
  { id: 'MOBILE_MOCK_TEST_RUNNER', label: 'Mobile Mock Test Runner (380px)' },
  { id: 'MOCK_TEST_RESULTS_AND_REVISION', label: 'Mock Test Results & Weak Topics' },
  { id: 'THEORY_READY_LEARNERS_QUEUE', label: 'Theory-Ready Learners Queue' },
];
