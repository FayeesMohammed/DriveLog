# Authorization Architecture (Phase 2)

## Canonical Permission Registry
- Authoritative TypeScript registry in `@driveflow/contracts` (`packages/contracts/src/permission-registry.ts`).
- Generated documentation in `docs/architecture/permission-registry.md`.
- Naming convention: `CAN_<ACTION>_<RESOURCE>` using the controlled verb vocabulary.
- Later phases propose new permissions via registry PRs with risk, scope, SoD, and owning phase rationale.

## Scopes & Central Authorization Service
- Scopes: `SCHOOL`, `BRANCH`, `OWN` (`UserProfileLink`), `ASSIGNED` (Phase 7 `IAssignmentLookupPort`), `LINKED` (Phase 6 `IGuardianLinkLookupPort`).
- `AuthorizationService` exposes `authorize(ctx, permission, resource?)`, `can(ctx, permission, resource?)`, `scopeFilter(ctx, permission)`, and `ResourcePolicy`.
- Implicit baseline grants (`CAN_VIEW_OWN_PROFILE`, `CAN_VIEW_NOTIFICATIONS`, `CAN_MANAGE_OWN_NOTIFICATION_PREFERENCES`) are evaluated in code for all active school users.

## Presets, Custom Roles & Escalation Protection
- System/preset roles: `ADMIN`, `BRANCH_MANAGER`, `FRONT_DESK`, `ACCOUNTS`, `LICENCE_COORDINATOR`, `INSTRUCTOR`, `OFFICE_STAFF`, `STUDENT`, `PARENT`.
- Custom roles cannot include `PLATFORM`, `SELF_SERVICE`, or `★` keys.
- Grantors cannot grant permissions they do not hold, widen scope, modify themselves, or deactivate the last active `ADMIN`.

## Separation of Duties (SoD) & Exceptional Access
- `SeparationOfDutiesService.assertSeparationOfDuties` enforces rule catalogue (`REFUND`, `EXPENSE`, `OUTGOING_PAYMENT`, `DISBURSEMENT`, `PAYROLL_APPROVAL`, `PAYOUT_AGREEMENT`, `FINANCIAL_ADJUSTMENT`, `PAYMENT_VERIFICATION`, `OPENING_BALANCE`, `MIGRATION`, `LICENCE_RULE`, `PERMISSION_GRANT`, `EXCEPTIONAL_ACCESS`).
- Waivers require `CAN_MANAGE_SECURITY_POLICY` and a written reason; payee, concerned-instructor, self-grant, and exceptional-access two-person rules are non-waivable.
- `TwoPersonExceptionalAccessService` enforces two-person approval, max 24h duration, read-only data-class scoping, and full audit logging.
