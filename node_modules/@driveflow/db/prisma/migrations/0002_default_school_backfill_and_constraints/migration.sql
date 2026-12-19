-- Phase 1 Safe Staged Default-School & Initial-Branch Backfill Migration
-- Idempotent migration for existing single-school deployments (Section 5.1).

INSERT INTO "School" ("id", "code", "name", "status", "timezone", "currency", "locale", "createdAt", "updatedAt")
VALUES (
  'school_default_001',
  'DEFAULT-SCHOOL',
  'DriveLog Default Driving School',
  'ACTIVE',
  'UTC',
  'USD',
  'en-US',
  NOW(),
  NOW()
)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Branch" ("id", "schoolId", "name", "isHeadquarters", "status", "createdAt", "updatedAt")
VALUES (
  'branch_default_hq_001',
  'school_default_001',
  'Main Headquarters',
  true,
  'ACTIVE',
  NOW(),
  NOW()
)
ON CONFLICT ("id") DO NOTHING;

-- Audit log entry for the default school & initial branch bootstrap
INSERT INTO "AuditLog" (
  "id", "actorUserId", "actorIsSystem", "action", "entityType", "entityId",
  "schoolId", "branchId", "afterMetadata", "correlationId", "source", "reason", "createdAt"
)
VALUES (
  'audit_default_bootstrap_001',
  'system-migration',
  true,
  'DATA_MIGRATION',
  'School',
  'school_default_001',
  'school_default_001',
  'branch_default_hq_001',
  '{"stage":"default_school_and_hq_branch_bootstrap"}'::jsonb,
  'migration-0002',
  'MIGRATION',
  'Phase 1 default school and initial headquarters branch creation',
  NOW()
)
ON CONFLICT ("id") DO NOTHING;
