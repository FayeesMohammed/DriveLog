-- Phase 11 Driving Progress, Versioned Skill Framework & Feedback Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "DrivingProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingSkillCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingSkillDefinition" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingSkillDefinitionVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingSkillAssessment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingProgressFeedback" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DrivingProgressHistory" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_driving_progress" ON "DrivingProgress"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_skill_category" ON "DrivingSkillCategory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_skill_def" ON "DrivingSkillDefinition"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_skill_def_ver" ON "DrivingSkillDefinitionVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_skill_assessment" ON "DrivingSkillAssessment"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_progress_feedback" ON "DrivingProgressFeedback"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_progress_history" ON "DrivingProgressHistory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
