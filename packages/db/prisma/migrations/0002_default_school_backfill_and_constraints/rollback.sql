-- Corrective / Rollback Procedure for 0002_default_school_backfill_and_constraints
-- Only safe to run when no operational business records reference school_default_001.

DELETE FROM "Branch"
WHERE "id" = 'branch_default_hq_001'
  AND "schoolId" = 'school_default_001';

DELETE FROM "School"
WHERE "id" = 'school_default_001'
  AND NOT EXISTS (SELECT 1 FROM "SchoolMembership" WHERE "schoolId" = 'school_default_001')
  AND NOT EXISTS (SELECT 1 FROM "StoredFile" WHERE "schoolId" = 'school_default_001');
