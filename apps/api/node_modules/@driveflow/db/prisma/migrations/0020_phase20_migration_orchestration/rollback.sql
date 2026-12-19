-- Rollback Phase 20 RLS policies

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'MigrationStagingRow',
    'MigrationOrchestrationBatch'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', lower(tbl) || '_school_isolation', tbl);
  END LOOP;
END $$;
