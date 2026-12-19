# Shared Services

## Private File Storage (`PrivateFileStorageService`)
- School-scoped keys (`schools/{schoolId}/{branchId|school-wide}/{fileId}`).
- Validates size limits, allowed extensions (`pdf`, `png`, `jpg`, `jpeg`, `webp`), magic-byte content-type sniffing, and malware-scan hook.
- Issues short-lived HMAC signed URLs (30–900s) only after backend school authorization.
- Logs uploads, signed URL issuance, and deletions to `AuditLog`.

## Idempotency Framework (`IdempotencyService`)
- Scoped by `(schoolId, operation, key)`.
- Computes SHA-256 request fingerprint; rejects key reuse with different payload (`IdempotencyConflictError`).
- Deduplicates concurrent in-flight requests and replays completed responses until expiry.

## Provenance Conventions (F-30)
- Migratable entities carry `provenance` (`NATIVE | IMPORTED`, default `NATIVE`) and `migrationBatchId` (nullable), enforced by `pnpm run ci:check-provenance`.

## Multi-School Test Fixtures
- `createMultiSchoolTestFixtures()` in `@driveflow/contracts` provisions two schools, two branches each, platform admin, school admins, branch-restricted users, and sample records.

## Offline Request Queue (`OfflineRequestQueue`)
- Mobile-first (`380px` baseline in `apps/web/src/styles/mobile-first.css`).
- Supports `SOS_REQUEST` and `SESSION_NOTE`; blocks financial operations offline.
- States: `PENDING_LOCAL`, `CONFIRMED`, `FAILED`. Never reports unconfirmed requests as `CONFIRMED`.

## PII-Safe Logging (`PiiSafeLogger`)
- Structured JSON logs with `correlationId`, `schoolId`, `branchId`, and automatic redaction of emails, phone numbers, bearer tokens, passwords, OTPs, secrets, and identity/address fields.
