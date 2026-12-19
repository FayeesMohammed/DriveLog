-- Phase 18: Analytics Read-Only Snapshots & Export Audit RLS

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'SharedAnalyticsSnapshot',
    'ReportExportAudit'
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
