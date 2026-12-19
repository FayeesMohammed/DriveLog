-- Corrective rollback for Phase 3 constraints
ALTER TABLE "LicenceRuleVersion" DROP CONSTRAINT IF EXISTS "LicenceRuleVersion_positive_days_chk";
