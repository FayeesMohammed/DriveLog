-- Rollback Phase 15 RLS policies

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'OpeningBalanceMigrationRecord',
    'Disbursement',
    'PayeeReference',
    'GovernmentFeeRemittance',
    'CreditNote',
    'PaymentAllocation',
    'Receipt',
    'Payment',
    'InstalmentScheduleItem',
    'InvoiceLineItem',
    'Invoice',
    'TaxProfile'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', lower(tbl) || '_school_isolation', tbl);
  END LOOP;
END $$;
