-- Phase 8 Fleet Management, Simulators, Breakdowns, Inspections & Traffic Fines Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "Vehicle"
  ADD CONSTRAINT "Vehicle_non_negative_odometer_chk"
  CHECK ("currentOdometerKm" >= 0);

ALTER TABLE "VehicleFine"
  ADD CONSTRAINT "VehicleFine_non_negative_amount_chk"
  CHECK ("amount" >= 0);

ALTER TABLE "Vehicle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SimulatorResource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleDocument" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleChecklist" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleInspection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleMaintenance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleBreakdown" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleOdometerRecord" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleFine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VehicleExpenseReference" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_vehicle" ON "Vehicle"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_simulator" ON "SimulatorResource"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_doc" ON "VehicleDocument"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_checklist" ON "VehicleChecklist"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_inspection" ON "VehicleInspection"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_maintenance" ON "VehicleMaintenance"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_breakdown" ON "VehicleBreakdown"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_odometer" ON "VehicleOdometerRecord"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_fine" ON "VehicleFine"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_vehicle_expense" ON "VehicleExpenseReference"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
