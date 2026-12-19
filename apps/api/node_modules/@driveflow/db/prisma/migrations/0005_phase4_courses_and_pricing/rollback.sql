-- Corrective rollback for Phase 4 constraints
ALTER TABLE "FeeComponent" DROP CONSTRAINT IF EXISTS "FeeComponent_non_negative_amount_chk";
ALTER TABLE "PricingSnapshot" DROP CONSTRAINT IF EXISTS "PricingSnapshot_non_negative_totals_chk";
