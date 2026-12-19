# Platform Administration

## Identity Separation
Platform administrators (`PlatformAdmin` with `PlatformRole`) are strictly separate from school-level `SCHOOL_ADMIN` memberships.

## School Onboarding Workflow
1. Platform admin invokes `createSchool` with unique `code`, `timezone`, `currency`, `locale`, initial branch, and first admin details.
2. School is created in `PENDING_SETUP`, initial HQ branch is created as `ACTIVE`, and an admin invitation is issued.
3. Upon first admin activation (`completeFirstAdminActivation`), `SCHOOL_ADMIN` membership is created and school transitions to `ACTIVE`.
4. Events (`school.created`, `branch.created`, `school.updated`) and `AuditLog` entries are recorded.

## Exceptional Access Controls
- Platform admins have zero silent access to school-owned business records.
- Exceptional access requires an `ExceptionalAccessGrant` with explicit `reason`, `scope`, bounded `durationMinutes` (1–480), `expiresAt`, revocation support, and full audit logging.
