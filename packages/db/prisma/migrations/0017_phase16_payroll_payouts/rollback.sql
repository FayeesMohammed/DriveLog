-- Rollback Phase 16 RLS policies

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'PayrollDeductionProposal',
    'PayrollLineItem',
    'PayrollEntry',
    'PayableBatch'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', lower(tbl) || '_school_isolation', tbl);
  END LOOP;
END $$;
