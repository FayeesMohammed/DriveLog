-- Corrective rollback for Phase 7 index and RLS policies
DROP INDEX IF EXISTS "StudentInstructorAssignment_one_active_per_student_idx";
DROP POLICY IF EXISTS "tenant_isolation_instructor_profile" ON "InstructorProfile";
DROP POLICY IF EXISTS "tenant_isolation_instructor_qual" ON "InstructorQualification";
DROP POLICY IF EXISTS "tenant_isolation_stu_inst_assign" ON "StudentInstructorAssignment";
DROP POLICY IF EXISTS "tenant_isolation_inst_handover" ON "InstructorHandover";
DROP POLICY IF EXISTS "tenant_isolation_inst_shift" ON "InstructorShift";
DROP POLICY IF EXISTS "tenant_isolation_inst_shift_exc" ON "InstructorShiftException";
DROP POLICY IF EXISTS "tenant_isolation_inst_leave" ON "InstructorLeaveRequest";
DROP POLICY IF EXISTS "tenant_isolation_payout_agr" ON "InstructorPayoutAgreement";
DROP POLICY IF EXISTS "tenant_isolation_payout_agr_ver" ON "InstructorPayoutAgreementVersion";
DROP POLICY IF EXISTS "tenant_isolation_payout_rate_rule" ON "InstructorPayoutRateRule";
