-- Phase 17: Centralized Notifications, Scheduled Reminders, Adapters & Inbox RLS

ALTER TABLE "NotificationTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NotificationTemplate" FORCE ROW LEVEL SECURITY;
CREATE POLICY "notification_template_school_isolation"
  ON "NotificationTemplate"
  USING ("schoolId" IS NULL OR "schoolId" = app.current_school_id())
  WITH CHECK ("schoolId" IS NULL OR "schoolId" = app.current_school_id());

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'NotificationPreference',
    'Notification',
    'NotificationDeliveryAttempt',
    'ScheduledReminderJob'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON %I USING ("schoolId" = app.current_school_id()) WITH CHECK ("schoolId" = app.current_school_id())',
      lower(tbl) || '_school_isolation',
      tbl
    );
  END LOOP;
END $$;
