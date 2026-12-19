-- Non-destructive corrective rollback for Phase 2 constraints/indexes
DROP INDEX IF EXISTS "User_fullName_trgm_idx";
ALTER TABLE "User" DROP CONSTRAINT IF EXISTS "User_identifier_required_chk";
ALTER TABLE "ExceptionalAccessGrant" DROP CONSTRAINT IF EXISTS "ExceptionalAccessGrant_max_24h_chk";
ALTER TABLE "ExceptionalAccessGrant" DROP CONSTRAINT IF EXISTS "ExceptionalAccessGrant_two_person_chk";
