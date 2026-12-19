-- Phase 7 Instructor Management, Shifts, Leave, Handover & Payout Agreements Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

CREATE UNIQUE INDEX IF NOT EXISTS "StudentInstructorAssignment_one_active_per_student_idx"
  ON "StudentInstructorAssignment" ("schoolId", "studentId")
  WHERE "isActive" = true;

ALTER TABLE "InstructorProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorQualification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StudentInstructorAssignment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorHandover" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorShift" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorShiftException" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorLeaveRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorPayoutAgreement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorPayoutAgreementVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InstructorPayoutRateRule" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_instructor_profile" ON "InstructorProfile"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_instructor_qual" ON "InstructorQualification"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_stu_inst_assign" ON "StudentInstructorAssignment"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_inst_handover" ON "InstructorHandover"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_inst_shift" ON "InstructorShift"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_inst_shift_exc" ON "InstructorShiftException"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_inst_leave" ON "InstructorLeaveRequest"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_payout_agr" ON "InstructorPayoutAgreement"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_payout_agr_ver" ON "InstructorPayoutAgreementVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_payout_rate_rule" ON "InstructorPayoutRateRule"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
