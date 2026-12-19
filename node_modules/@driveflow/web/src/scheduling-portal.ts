export type Phase9PageId =
  | 'STUDENT_SELF_BOOKING_PORTAL'
  | 'STAFF_SCHEDULER_CALENDAR'
  | 'ENTITLEMENT_LEDGER_VIEW'
  | 'RECURRING_SERIES_BUILDER'
  | 'WAITLIST_QUEUE'
  | 'DISRUPTION_REASSIGNMENT_CONSOLE';

export const PHASE9_UI_PAGES: readonly { id: Phase9PageId; label: string }[] = [
  { id: 'STUDENT_SELF_BOOKING_PORTAL', label: 'Student Self-Booking & Credits' },
  { id: 'STAFF_SCHEDULER_CALENDAR', label: 'Staff Scheduling Calendar' },
  { id: 'ENTITLEMENT_LEDGER_VIEW', label: 'Entitlement Ledger & History' },
  { id: 'RECURRING_SERIES_BUILDER', label: 'Recurring Lesson Series' },
  { id: 'WAITLIST_QUEUE', label: 'Waitlist & Slot Offers' },
  { id: 'DISRUPTION_REASSIGNMENT_CONSOLE', label: 'Disruption & Breakdown Reassignment' },
];
