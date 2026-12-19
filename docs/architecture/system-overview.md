# System Overview

DriveLog (DriveFlow) is a multi-tenant Driving School Management System organized around the hierarchy:

`Platform -> School -> Branch`

## Packages & Apps
- `packages/contracts` (`@driveflow/contracts`): Shared enums, DTOs, `OperationContext`, event envelope & schema definitions, service ports, fake adapters, and multi-school test fixtures.
- `packages/db` (`@driveflow/db`): PostgreSQL Prisma schema, staged SQL migrations, and `enforceTenantQueryArgs` tenant-aware data-access guard.
- `apps/api` (`@driveflow/api`): Backend foundation services (tenant context resolution, platform onboarding, branch management, outbox & priority lanes, scheduler & reminder contracts, private file storage, idempotency, settings lookup, audit logging, PII-safe logger).
- `apps/web` (`@driveflow/web`): Frontend context shell, mobile-first (`380px`) CSS baseline, and offline-tolerant request queue (`PENDING_LOCAL`, `CONFIRMED`, `FAILED`).
