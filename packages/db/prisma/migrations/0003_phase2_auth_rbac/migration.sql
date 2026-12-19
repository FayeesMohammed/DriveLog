-- Phase 2 Authentication, RBAC, Scopes, Sessions, MFA, OTP, SoD & Search Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

-- Enable pg_trgm for indexed user name search (Section 14.2)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "User_fullName_trgm_idx"
  ON "User" USING gin ("fullName" gin_trgm_ops);

-- Enforce at least one identifier (email or phoneE164) on User
ALTER TABLE "User"
  ADD CONSTRAINT "User_identifier_required_chk"
  CHECK ("email" IS NOT NULL OR "phoneE164" IS NOT NULL);

-- Enforce max 24-hour duration on ExceptionalAccessGrant (Section 10)
ALTER TABLE "ExceptionalAccessGrant"
  ADD CONSTRAINT "ExceptionalAccessGrant_max_24h_chk"
  CHECK ("expiresAt" <= "grantedAt" + INTERVAL '24 hours');

-- Enforce two-person approval on ExceptionalAccessGrant (Section 10)
ALTER TABLE "ExceptionalAccessGrant"
  ADD CONSTRAINT "ExceptionalAccessGrant_two_person_chk"
  CHECK ("approvedByPlatformAdminId" IS NULL OR "approvedByPlatformAdminId" <> "platformAdminId");

-- Row-Level Security for Phase 2 school-owned tables
ALTER TABLE "UserProfileLink" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Role" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserRole" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserPermissionGrant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SecurityPolicy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SoDWaiver" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_user_profile_link" ON "UserProfileLink"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_role" ON "Role"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_user_role" ON "UserRole"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_user_perm_grant" ON "UserPermissionGrant"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_security_policy" ON "SecurityPolicy"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_sod_waiver" ON "SoDWaiver"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
