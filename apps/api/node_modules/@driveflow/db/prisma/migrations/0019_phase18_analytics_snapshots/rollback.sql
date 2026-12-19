-- Rollback Phase 18 RLS policies

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'ReportExportAudit',
    'SharedAnalyticsSnapshot'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', lower(tbl) || '_school_isolation', tbl);
  END LOOP;
END $$;
