-- Phase 5 Enquiries, Follow-ups, Trials, Admissions & Mobile Signatures Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "Enquiry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EnquiryStatusHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FollowUp" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TrialRequest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdmissionApplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AdmissionSignature" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Enrollment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StandalonePurchase" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_enquiry" ON "Enquiry"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_enquiry_history" ON "EnquiryStatusHistory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_follow_up" ON "FollowUp"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_trial_request" ON "TrialRequest"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_admission_app" ON "AdmissionApplication"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_admission_sig" ON "AdmissionSignature"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_enrollment" ON "Enrollment"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_standalone_purchase" ON "StandalonePurchase"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
