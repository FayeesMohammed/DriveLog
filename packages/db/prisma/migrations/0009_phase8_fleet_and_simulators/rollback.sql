-- Corrective rollback for Phase 8 constraints and RLS policies
ALTER TABLE "Vehicle" DROP CONSTRAINT IF EXISTS "Vehicle_non_negative_odometer_chk";
ALTER TABLE "VehicleFine" DROP CONSTRAINT IF EXISTS "VehicleFine_non_negative_amount_chk";
DROP POLICY IF EXISTS "tenant_isolation_vehicle" ON "Vehicle";
DROP POLICY IF EXISTS "tenant_isolation_simulator" ON "SimulatorResource";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_doc" ON "VehicleDocument";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_checklist" ON "VehicleChecklist";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_inspection" ON "VehicleInspection";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_maintenance" ON "VehicleMaintenance";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_breakdown" ON "VehicleBreakdown";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_odometer" ON "VehicleOdometerRecord";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_fine" ON "VehicleFine";
DROP POLICY IF EXISTS "tenant_isolation_vehicle_expense" ON "VehicleExpenseReference";
