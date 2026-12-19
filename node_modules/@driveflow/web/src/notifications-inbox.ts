export type Phase17PageId =
  | 'NOTIFICATION_BELL_DROPDOWN'
  | 'NOTIFICATION_INBOX'
  | 'NOTIFICATION_PREFERENCES'
  | 'NOTIFICATION_ADMIN_CONSOLE';

export const PHASE17_UI_PAGES: readonly { id: Phase17PageId; label: string }[] = [
  { id: 'NOTIFICATION_BELL_DROPDOWN', label: 'Top-Bar Notification Bell & Urgent Banner' },
  { id: 'NOTIFICATION_INBOX', label: 'Full Notification Inbox (/notifications)' },
  { id: 'NOTIFICATION_PREFERENCES', label: 'Channel & Quiet Hours Preferences' },
  { id: 'NOTIFICATION_ADMIN_CONSOLE', label: 'Templates, Adapters, Deliveries & Cron Monitor' },
];
