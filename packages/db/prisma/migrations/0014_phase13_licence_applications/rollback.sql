-- Corrective rollback for Phase 13 RLS policies
DROP POLICY IF EXISTS "tenant_isolation_licence_app" ON "LicenceApplication";
DROP POLICY IF EXISTS "tenant_isolation_ll_validity" ON "LLValidityRecord";
DROP POLICY IF EXISTS "tenant_isolation_licence_app_doc" ON "LicenceApplicationDocument";
DROP POLICY IF EXISTS "tenant_isolation_licence_history" ON "LicenceStatusHistory";
DROP POLICY IF EXISTS "tenant_isolation_licence_rem_log" ON "LicenceReminderLog";
