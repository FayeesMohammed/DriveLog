-- Corrective rollback for Phase 10 constraint and RLS policies
ALTER TABLE "SessionExecution" DROP CONSTRAINT IF EXISTS "SessionExecution_odometer_order_chk";
DROP POLICY IF EXISTS "tenant_isolation_session_execution" ON "SessionExecution";
DROP POLICY IF EXISTS "tenant_isolation_group_attendance" ON "GroupAttendanceRecord";
DROP POLICY IF EXISTS "tenant_isolation_sos_incident" ON "SosIncident";
DROP POLICY IF EXISTS "tenant_isolation_completed_work" ON "CompletedWorkRecord";
