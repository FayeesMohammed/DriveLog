-- Corrective rollback for Phase 11 RLS policies
DROP POLICY IF EXISTS "tenant_isolation_driving_progress" ON "DrivingProgress";
DROP POLICY IF EXISTS "tenant_isolation_skill_category" ON "DrivingSkillCategory";
DROP POLICY IF EXISTS "tenant_isolation_skill_def" ON "DrivingSkillDefinition";
DROP POLICY IF EXISTS "tenant_isolation_skill_def_ver" ON "DrivingSkillDefinitionVersion";
DROP POLICY IF EXISTS "tenant_isolation_skill_assessment" ON "DrivingSkillAssessment";
DROP POLICY IF EXISTS "tenant_isolation_progress_feedback" ON "DrivingProgressFeedback";
DROP POLICY IF EXISTS "tenant_isolation_progress_history" ON "DrivingProgressHistory";
