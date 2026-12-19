-- Phase 1 Initial Schema & Reviewed Constraints
-- All raw-SQL constraints and RLS policies in this migration are registered in
-- docs/architecture/database-ownership.md (F-31).

-- Partial unique index: at most one headquarters branch per school
CREATE UNIQUE INDEX IF NOT EXISTS "Branch_one_hq_per_school_idx"
  ON "Branch" ("schoolId")
  WHERE "isHeadquarters" = true;

-- Check constraint: ExceptionalAccessGrant expiresAt must be after grantedAt
ALTER TABLE "ExceptionalAccessGrant"
  ADD CONSTRAINT "ExceptionalAccessGrant_expiry_after_grant_chk"
  CHECK ("expiresAt" > "grantedAt");

-- Check constraint: OutboxEvent school events must carry schoolId unless platform event
ALTER TABLE "OutboxEvent"
  ADD CONSTRAINT "OutboxEvent_tenant_scope_chk"
  CHECK ("isPlatformEvent" = true OR "schoolId" IS NOT NULL);

-- Check constraint: Setting scope alignment
ALTER TABLE "Setting"
  ADD CONSTRAINT "Setting_scope_alignment_chk"
  CHECK (
    ("scope" = 'PLATFORM' AND "schoolId" IS NULL AND "branchId" IS NULL) OR
    ("scope" = 'SCHOOL' AND "schoolId" IS NOT NULL AND "branchId" IS NULL) OR
    ("scope" = 'BRANCH' AND "schoolId" IS NOT NULL AND "branchId" IS NOT NULL)
  );

-- PostgreSQL Row-Level Security (RLS) baseline for school-owned tables
-- Uses transaction-scoped setting: SET LOCAL app.current_school_id = '<schoolId>'
-- Platform bypass requires explicit SET LOCAL app.bypass_rls = 'true' inside audited admin/migration paths.
ALTER TABLE "Branch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchoolMembership" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StoredFile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "IdempotencyRecord" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_branch" ON "Branch"
  USING (
    current_setting('app.bypass_rls', true) = 'true'
    OR "schoolId" = current_setting('app.current_school_id', true)
  );

CREATE POLICY "tenant_isolation_membership" ON "SchoolMembership"
  USING (
    current_setting('app.bypass_rls', true) = 'true'
    OR "schoolId" = current_setting('app.current_school_id', true)
  );

CREATE POLICY "tenant_isolation_stored_file" ON "StoredFile"
  USING (
    current_setting('app.bypass_rls', true) = 'true'
    OR "schoolId" = current_setting('app.current_school_id', true)
  );

CREATE POLICY "tenant_isolation_idempotency" ON "IdempotencyRecord"
  USING (
    current_setting('app.bypass_rls', true) = 'true'
    OR "schoolId" = current_setting('app.current_school_id', true)
  );
