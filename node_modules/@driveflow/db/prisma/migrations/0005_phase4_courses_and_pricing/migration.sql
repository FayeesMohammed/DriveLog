-- Phase 4 Course Builder, Packages, Standalone Products, Add-ons & Pricing Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "FeeComponent"
  ADD CONSTRAINT "FeeComponent_non_negative_amount_chk"
  CHECK ("amount" >= 0);

ALTER TABLE "PricingSnapshot"
  ADD CONSTRAINT "PricingSnapshot_non_negative_totals_chk"
  CHECK ("totalAmount" >= 0 AND "governmentFeeTotal" >= 0 AND "dueBeforeTestTotal" >= 0);

ALTER TABLE "CourseCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CourseProduct" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NextCoursePathway" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AddonService" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PricingVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FeeComponent" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PricingSnapshot" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_course_category" ON "CourseCategory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_course_product" ON "CourseProduct"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_next_pathway" ON "NextCoursePathway"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_addon_service" ON "AddonService"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_pricing_version" ON "PricingVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_fee_component" ON "FeeComponent"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_pricing_snapshot" ON "PricingSnapshot"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
