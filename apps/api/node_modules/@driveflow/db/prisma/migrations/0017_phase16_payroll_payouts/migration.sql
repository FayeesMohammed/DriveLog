-- Phase 16: Payroll Runs, Entries, Line Items & Deduction Proposals RLS

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'PayableBatch',
    'PayrollEntry',
    'PayrollLineItem',
    'PayrollDeductionProposal'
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
