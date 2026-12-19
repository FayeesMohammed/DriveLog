-- Corrective rollback for Phase 5 RLS policies
DROP POLICY IF EXISTS "tenant_isolation_enquiry" ON "Enquiry";
DROP POLICY IF EXISTS "tenant_isolation_enquiry_history" ON "EnquiryStatusHistory";
DROP POLICY IF EXISTS "tenant_isolation_follow_up" ON "FollowUp";
DROP POLICY IF EXISTS "tenant_isolation_trial_request" ON "TrialRequest";
DROP POLICY IF EXISTS "tenant_isolation_admission_app" ON "AdmissionApplication";
DROP POLICY IF EXISTS "tenant_isolation_admission_sig" ON "AdmissionSignature";
DROP POLICY IF EXISTS "tenant_isolation_enrollment" ON "Enrollment";
DROP POLICY IF EXISTS "tenant_isolation_standalone_purchase" ON "StandalonePurchase";
