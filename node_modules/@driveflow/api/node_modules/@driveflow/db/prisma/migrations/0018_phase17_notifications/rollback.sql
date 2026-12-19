-- Rollback Phase 17 RLS policies

DROP POLICY IF EXISTS "notification_template_school_isolation" ON "NotificationTemplate";

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'ScheduledReminderJob',
    'NotificationDeliveryAttempt',
    'Notification',
    'NotificationPreference'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', lower(tbl) || '_school_isolation', tbl);
  END LOOP;
END $$;
