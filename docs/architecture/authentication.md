# Authentication Architecture (Phase 2)

## Account Kinds & Separation
- **Platform Administrators (`PlatformAdmin`)**: Separate login surface, `aud=platform` tokens, mandatory TOTP MFA, hashed recovery codes, no `SchoolMembership`.
- **Staff (`STAFF`)**: Email or E.164 phone + password (`scrypt` hashed, min length 10, breached-password denylist), optional MFA (mandatory for sensitive roles when `requireMfaForSensitiveRoles` is enabled).
- **Students (`STUDENT`) & Guardians (`GUARDIAN` / `PARENT`)**: E.164 phone OTP (6-digit CSPRNG, HMAC-SHA256 stored, 5-min expiry, max 5 attempts, 60s resend cooldown, single-use, purpose-bound).

## Production OTP Guard
`assertOtpStartupSafety` fails startup if `NODE_ENV === 'production'` and `allowTestOtpMode === true`.

## Sessions & Immediate Revocation
- Short-lived access tokens (<= 15 minutes) + rotating refresh tokens in `RefreshTokenFamily`.
- Refresh token reuse revokes the entire token family and records `REFRESH_REUSE_DETECTED`.
- `securityVersion` is incremented on role, permission, scope, status, or credential changes, revoking effective access on the next request.

## Recovery & Rate Limiting
- Single-use hashed password reset tokens (<= 30 min expiry) with uniform anti-enumeration responses.
- `ExponentialRateLimiter` per account and per IP without permanent victim-DoS lockouts.
