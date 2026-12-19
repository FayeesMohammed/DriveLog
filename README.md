# DriveFlow / DriveLog — Multi-School Driving School Management System

DriveFlow is a multi-tenant, branch-aware Driving School Management System designed for **any driving school** (configurable by school, branch, and jurisdiction).

For the complete phase-by-phase documentation map, see **[docs/INDEX.md](docs/INDEX.md)**.

## Workspace Architecture

| Package / App | Purpose |
| --- | --- |
| `packages/contracts` (`@driveflow/contracts`) | Single source of truth for shared enums, DTOs, `OperationContext`, event schemas, service ports, and canonical permission registry (`226` active keys). |
| `packages/db` (`@driveflow/db`) | Prisma schema (`3,500+` lines), PostgreSQL RLS migrations (`0001`–`0020`), and tenant-enforced Prisma client (`SCHOOL_OWNED_MODELS`). |
| `apps/api` (`@driveflow/api`) | Domain services across Phases 1–20 (tenant/branch core, auth/RBAC, settings, courses, enquiries/admissions, students, instructors, fleet, scheduling/entitlements, live sessions, driving progress, theory/mock tests, licence pipelines, official tests, GST finance/disbursements, payroll, notifications, analytics, and migration). |
| `apps/web` (`@driveflow/web`) | Typed frontend shell, offline request queue, styles, and UI page registries. |
| `tests/` | End-to-end and contract test suites covering Phases 1–20 (`46` tests across `23` suites). |

## Quick Start

```powershell
# 1. Install dependencies
pnpm install

# 2. Build all workspace packages sequentially (recommended on Windows)
pnpm -r --workspace-concurrency=1 build

# 3. Typecheck all packages
pnpm run typecheck

# 4. Validate Prisma schema & CI policy checks (raw SQL, provenance, permissions)
$env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/drivelog"
pnpm --filter @driveflow/db run prisma:validate
pnpm run ci:check

# 5. Run all tests (Phases 1-20)
pnpm test
```

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection string for Prisma schema validation and migrations.
- Channel adapters (Email / SMS / WhatsApp) run in deterministic `SandboxChannelAdapter` mode by default when external provider credentials are not configured.
- AI features are **disabled** (`NO_APPROVED_AI_SCOPE` in `docs/architecture/phase19-decision-record.json`).
