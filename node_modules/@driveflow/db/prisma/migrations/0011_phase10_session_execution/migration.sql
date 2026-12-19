-- Phase 10 Live Session Execution, Group Attendance, SOS & CompletedWorkRecord Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "SessionExecution"
  ADD CONSTRAINT "SessionExecution_odometer_order_chk"
  CHECK ("endingOdometerKm" IS NULL OR "startingOdometerKm" IS NULL OR "endingOdometerKm" >= "startingOdometerKm");

ALTER TABLE "SessionExecution" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "GroupAttendanceRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SosIncident" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CompletedWorkRecord" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_session_execution" ON "SessionExecution"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_group_attendance" ON "GroupAttendanceRecord"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_sos_incident" ON "SosIncident"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_completed_work" ON "CompletedWorkRecord"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
