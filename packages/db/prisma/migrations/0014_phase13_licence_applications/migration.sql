-- Phase 13 Licence Applications, LL Validity, 30-Day Wait Period & RTO Tracking Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "LicenceApplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LLValidityRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LicenceApplicationDocument" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LicenceStatusHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LicenceReminderLog" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_licence_app" ON "LicenceApplication"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_ll_validity" ON "LLValidityRecord"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_licence_app_doc" ON "LicenceApplicationDocument"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_licence_history" ON "LicenceStatusHistory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_licence_rem_log" ON "LicenceReminderLog"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
