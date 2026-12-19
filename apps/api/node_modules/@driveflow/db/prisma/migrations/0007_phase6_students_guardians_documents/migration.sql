-- Phase 6 Student Profiles, Guardian Relationships, Consent & Documents Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

CREATE INDEX IF NOT EXISTS "StudentProfile_fullName_trgm_idx"
  ON "StudentProfile" USING gin ("fullName" gin_trgm_ops);

ALTER TABLE "StudentProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GuardianProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GuardianStudentLink" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudentDocument" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DocumentRequirement" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_student_profile" ON "StudentProfile"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_guardian_profile" ON "GuardianProfile"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_guardian_link" ON "GuardianStudentLink"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_student_doc" ON "StudentDocument"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_doc_req" ON "DocumentRequirement"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
