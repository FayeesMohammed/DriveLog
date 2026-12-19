-- Phase 3 School Settings, Operating Shifts, Outcome Matrix & Licence Rules Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "LicenceRuleVersion"
  ADD CONSTRAINT "LicenceRuleVersion_positive_days_chk"
  CHECK ("llValidityDays" > 0 AND "dlWaitAfterLlDays" >= 0 AND "dlTestWaitAfterFailDays" >= 0);

ALTER TABLE "SchoolSetting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BranchSettingOverride" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OperatingShift" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchoolHoliday" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SessionOutcomeMatrixVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LicenceRuleTemplate" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LicenceRuleVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SettingsAuditLog" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_school_setting" ON "SchoolSetting"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_branch_override" ON "BranchSettingOverride"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_operating_shift" ON "OperatingShift"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_school_holiday" ON "SchoolHoliday"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_outcome_matrix" ON "SessionOutcomeMatrixVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_licence_template" ON "LicenceRuleTemplate"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_licence_version" ON "LicenceRuleVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_settings_audit" ON "SettingsAuditLog"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
