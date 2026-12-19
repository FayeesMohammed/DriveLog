-- Corrective rollback for Phase 6 index and RLS policies
DROP INDEX IF EXISTS "StudentProfile_fullName_trgm_idx";
DROP POLICY IF EXISTS "tenant_isolation_student_profile" ON "StudentProfile";
DROP POLICY IF EXISTS "tenant_isolation_guardian_profile" ON "GuardianProfile";
DROP POLICY IF EXISTS "tenant_isolation_guardian_link" ON "GuardianStudentLink";
DROP POLICY IF EXISTS "tenant_isolation_student_doc" ON "StudentDocument";
DROP POLICY IF EXISTS "tenant_isolation_doc_req" ON "DocumentRequirement";
