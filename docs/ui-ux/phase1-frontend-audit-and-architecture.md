# DriveFlow — UI/UX Phase 1: Existing Frontend Audit & UI Architecture Blueprint

> **Status:** Audit Complete — Awaiting approval before UI/UX Phase 2.  
> **Rule:** Every observation below is verified directly against the repository (`apps/web`, `apps/api`, `packages/contracts`, `scripts/serve.mjs`).

---

## 1. Frontend Architecture Report

| Dimension | Current Repository Reality |
| --- | --- |
| **Framework & Version** | **Zero UI framework installed** (`apps/web/package.json` depends only on `@driveflow/contracts` and TypeScript `^5.7.2`; no React, Next.js, Vue, or Vite). |
| **Application Entry Point** | [apps/web/src/index.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/index.ts) (exports TypeScript descriptors/helpers) + [scripts/serve.mjs](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/scripts/serve.mjs) (Node `http` server serving `renderDriveFlowHtml()` from [apps/web/src/app-shell.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/app-shell.ts)). |
| **Routing Architecture** | Client-side tab switching (`showTab(tab, btn)`) in `app-shell.ts`; no URL router (`history.pushState` or file-based routes). |
| **Page Components** | `apps/web/src/*.ts` files (`settings-console.ts`, `course-builder.ts`, `enquiry-admission.ts`, `student-portal.ts`, `instructor-console.ts`, `fleet-console.ts`, `scheduling-portal.ts`, `session-execution.ts`, `driving-progress.ts`, `theory-portal.ts`, `licence-pipelines.ts`, `official-tests.ts`, `finance-console.ts`, `payroll-console.ts`, `notifications-inbox.ts`, `analytics-dashboards.ts`, `migration-console.ts`) export **typed page ID arrays & helper types only** — not rendered views. |
| **Layout & Reusable Components** | Inline HTML/CSS in `app-shell.ts` (`.card`, `.grid`, `table`, `.modal-backdrop`, `.tag`). No reusable component library. |
| **Styling & Theme** | Two disconnected CSS systems: [mobile-first.css](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/styles/mobile-first.css) (light theme `--dl-*` tokens) vs. inline dark theme CSS in [app-shell.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/app-shell.ts) (`#0f172a` / `#1e293b` / `#38bdf8`). |
| **Icon / Chart / Calendar Libraries** | **None installed.** Unicode emojis used in `app-shell.ts`; no chart or calendar library. |
| **Forms & Validation** | **None** in `apps/web` (only backend service-level validation). |
| **State Management & Data Fetching** | Vanilla `fetch()` in `app-shell.ts` + [offline-queue.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/offline-queue.ts) (`OfflineRequestQueue` for `SOS_REQUEST` & `SESSION_NOTE`). |
| **Auth & Permission Integration** | [context-shell.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/context-shell.ts) defines `FrontendSessionContext` & `selectActiveBranch()`, but `app-shell.ts` has **no login screen, no session cookie/JWT flow, and no permission-gated action checks**. |

---

## 2. Backend API Integration Inventory

> **Critical Finding:** `apps/api/src/` contains **domain service classes using in-memory `Map` stores**, **not** NestJS HTTP controllers. Only **4 HTTP endpoints** exist today in [scripts/serve.mjs](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/scripts/serve.mjs).

### A. Existing Live HTTP Endpoints (`scripts/serve.mjs`)
| Endpoint | Method | Purpose | Request / Response | Frontend Integrated? |
| --- | --- | --- | --- | --- |
| `/` | `GET` | Serves `renderDriveFlowHtml()` | `text/html` | Yes (`app-shell.ts`) |
| `/api/dashboard?preset=` | `GET` | Returns `overview`, `disbursements`, `notifications`, `unreadCount` | Query: `TODAY \| THIS_WEEK \| THIS_MONTH` | Yes (`app-shell.ts`) |
| `/api/notifications/mark-all-read` | `POST` | Marks all inbox notifications read | `{ markedRead: number }` | Yes (`app-shell.ts`) |
| `/api/snapshots` | `POST` | Creates zero-PII Phase 18 shared snapshot | Body: `{ preset }` → `SharedAnalyticsSnapshotDto` | Yes (`app-shell.ts`) |

### B. Backend Service Modules Lacking HTTP Endpoints (Blocker for Full UI)
All 30+ domain modules in `apps/api/src/` expose TypeScript methods (tested across `tests/phase1`–`phase20`), but **do not yet have HTTP routes, pagination envelopes, or OpenAPI/REST controllers**:
- **Auth, Schools, Branches, Staff, Permissions:** `PasswordService`, `SessionService`, `MfaService`, `OtpService`, `PlatformOnboardingService`, `BranchService`, `RolesService`, `AuthorizationService`.
- **Enquiries, Admissions, Students, Guardians, Documents:** `EnquiryService`, `AdmissionService`, `StudentProfileService`.
- **Courses, Packages, Pricing:** `CourseCatalogService`.
- **Instructors & Fleet:** `InstructorService`, `PayoutAgreementService`, `FleetService`.
- **Scheduling, Bookings, Entitlements, Live Lessons:** `SchedulingService`, `EntitlementLedgerService`, `SessionExecutionService`.
- **Progress, Assessments, Theory, Licence & Tests:** `DrivingProgressService`, `TheoryService`, `LicenceApplicationService`, `Phase14TestService`.
- **Payments, Invoices, Expenses, Payroll, Reports, Notifications, Migration:** `Phase15FinanceService`, `Phase16PayrollService`, `Phase17NotificationService`, `Phase18AnalyticsService`, `Phase20MigrationService`.

---

## 3. Role & Permission Mapping (Canonical Phase 2 Registry)

Source of truth: [permission-registry.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/packages/contracts/src/permission-registry.ts) (`226` active keys) and [role-presets.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/api/src/roles/role-presets.ts).

| Role (`SystemRoleKey` / `SchoolRole`) | Scope | Key Canonical Permissions | Required Interface |
| --- | --- | --- | --- |
| **Admin / Owner** (`ADMIN` / `SCHOOL_ADMIN`) | `SCHOOL` | All `STAFF` permissions (`CAN_MANAGE_SCHOOL_SETTINGS`, `CAN_MANAGE_COURSES`, `CAN_MANAGE_FLEET`, `CAN_APPROVE_PAYROLL`, `CAN_VIEW_DASHBOARD`, `CAN_EXPORT_REPORTS`, `CAN_SHARE_REPORTS`, etc., subject to SoD) | Full school & branch console, settings, finance, payroll, analytics, migration |
| **Branch Manager / Ops** (`BRANCH_MANAGER`) | `BRANCH` | Operational, enquiries, admissions, students, instructors, fleet, `CAN_REPORT_VEHICLE_BREAKDOWNS`, bookings, sessions, progress, LL/DL pipelines, view-only financials | Branch ops dashboard, scheduling/disruption board, fleet & licence pipelines |
| **Instructor** (`INSTRUCTOR`) | `ASSIGNED` / `BRANCH` / `OWN` | `CAN_VIEW_STUDENTS`, `CAN_START_LESSONS`, `CAN_COMPLETE_LESSONS`, `CAN_MANAGE_SKILL_ASSESSMENTS`, `CAN_RECORD_INTERNAL_ASSESSMENT_RESULTS`, `CAN_TRIGGER_SOS`, `CAN_VIEW_OWN_SCHEDULE`, `CAN_VIEW_OWN_PAYSLIP` | Mobile-first daily schedule, live session execution (PIN/checklists/SOS), quick-glance progress, own payslips |
| **Student** (`STUDENT`) | `OWN` | `CAN_VIEW_OWN_TRAINING`, `CAN_VIEW_OWN_FINANCIALS`, `CAN_MAKE_OWN_PAYMENTS`, `CAN_VIEW_OWN_DOCUMENTS`, `CAN_UPLOAD_OWN_DOCUMENTS`, `CAN_CREATE_SELF_BOOKINGS`, `CAN_TAKE_MOCK_TESTS` | Student portal: self-booking, mobile mock tests, driving progress, licence countdown, invoices/receipts |
| **Parent / Guardian** (`PARENT` / `GUARDIAN`) | `LINKED` (+ Phase 6 `GuardianLinkFlag`) | `CAN_VIEW_OWN_TRAINING` (`VIEW_TRAINING`), `CAN_VIEW_OWN_FINANCIALS` / `CAN_MAKE_OWN_PAYMENTS` (`VIEW_FINANCIALS`), `RECEIVE_NOTIFICATIONS`, `MANAGE_BOOKINGS` | Linked learner progress (excluding internal staff notes), lesson schedule, fee payment & receipts |

> **Security Rule:** Frontend visibility never enforces security. Every action is authorized server-side via `AuthorizationService.authorize(ctx, permissionKey)`.

---

## 4. Existing Page Inventory

| Page / Module | Route | Backend Module | API Wired? | Roles | Status | Missing UI Elements |
| --- | --- | --- | --- | --- | --- | --- |
| **Executive Overview** | `/` (`tab-overview`) | `Phase18AnalyticsService` | `GET /api/dashboard` | Admin | `PARTIALLY IMPLEMENTED` | Branch filter, custom date range, CSV/PDF export button |
| **LL/DL Pipelines** | `/` (`tab-pipelines`) | `LicenceApplicationService` | Summary only | Admin, Coordinator | `PARTIALLY IMPLEMENTED` | Kanban pipeline board, doc checklist, RTO ref form, 30-day wait queue |
| **GST Finance & Fleet Costs** | `/` (`tab-finance`) | `Phase15FinanceService` | Disbursement list only | Admin, Accounts | `PARTIALLY IMPLEMENTED` | Invoice creator, GST print view, payment/receipt modal, govt remittance |
| **Notification Inbox** | `/` (`tab-notifications`) | `Phase17NotificationService` | `GET /api/dashboard`, `POST mark-all-read` | All | `PARTIALLY IMPLEMENTED` | Individual mark-read, category/urgent filters, deep-link routing, preferences |
| **Share These Numbers Modal** | `/` (`modal`) | `Phase18AnalyticsService` | `POST /api/snapshots` | Admin | `COMPLETE` (for preview) | Revoke snapshot action, copy-to-clipboard button |
| **Auth / Login / MFA / School Switcher** | — | `Authentication` / `Sessions` | No | All | `MISSING` | Login, OTP/MFA, password recovery, school/branch switcher |
| **Enquiries, Trials & Signature Admission** | — | `Phase5` | No | Admin, Front Desk | `MISSING` | Public intake form, follow-up queue, mobile touch signature pad |
| **Courses, Students, Instructors, Fleet** | — | `Phases 4, 6, 7, 8` | No | Admin, Manager | `MISSING` | CRUD forms, doc verification drawers, breakdown & fine attribution UI |
| **Scheduling, Calendar & Live Session** | — | `Phases 9, 10` | No | Admin, Instructor, Student | `MISSING` | Interactive slot calendar, waitlist/disruption board, PIN/checklist/SOS UI |
| **Progress, Mock Tests, Official Tests, Payroll, Migration** | — | `Phases 11, 12, 14, 16, 20` | No | Role-specific | `MISSING` | Skill rubric, mobile mock test, dueBeforeTest override, payslip & migration UI |

---

## 5. UI/UX Gap Analysis

- **Navigation Consistency:** Sidebar only covers 4 admin tabs; no role-aware navigation for Instructor, Student, or Guardian.
- **Information Hierarchy & Visual Consistency:** `mobile-first.css` (light) and `app-shell.ts` (dark) conflict; no unified design token file.
- **Forms, Tables, Search & Filters:** Zero interactive forms, no pagination, no column sorting, no search bars (despite `FederatedSearchService` existing on backend).
- **Responsive & Accessibility:** `app-shell.ts` uses a fixed `270px` sidebar with no mobile drawer/hamburger at `380px`, missing ARIA labels on modal/tabs, and no keyboard focus traps.
- **Loading, Empty & Error States:** No skeleton loaders, no empty-state illustrations/messages, and no user-visible error banners on failed `fetch()` calls.

---

## 6. Proposed Navigation & Component Architecture

Using the existing TypeScript + HTML/CSS architecture (or progressive enhancement without breaking `@driveflow/web` exports):
- **Shared App Shell:** Responsive top bar (school/branch context pill, role badge, notification bell, user menu) + collapsible sidebar (desktop) / bottom nav or drawer (mobile `380px`).
- **Role-Based Navigation:**
  - *Admin / Branch Manager:* Overview, Enquiries & Admissions, Scheduling & Disruptions, Students & Guardians, Instructors, Fleet & Simulators, Courses & Settings, Licence & Tests, Finance & Payroll, Analytics & Migration.
  - *Instructor:* My Schedule, Live Session Execution, My Learners & Progress, Internal Assessments, Leave & Sick Call, My Payslips.
  - *Student:* My Courses & Bookings, Mock Tests, Driving Progress, Licence & Test Status, Fees & Receipts.
  - *Parent / Guardian:* Linked Learner Switcher, Progress Summary, Schedule, Payments & Receipts.
- **Reusable Primitives:** `PageHeader`, `KpiCard`, `DataTable` (sort/filter/empty/loading), `FormField` + `ValidationBanner`, `ModalDrawer`, `StatusPill`, `PermissionGate` (UX convenience only; backend remains authoritative).

---

## 7. Design System Specification

- **Palette (Light Operational Default):**
  - Primary: `#0284C7` (Hover `#0369A1`), Secondary: `#475569`
  - Background: `#F8FAFC`, Surface: `#FFFFFF`, Subtle Surface: `#F1F5F9`
  - Text: `#0F172A` (primary), `#475569` (secondary), `#94A3B8` (muted)
  - Semantic: Success `#15803D` / `#DCFCE7`, Warning `#B45309` / `#FEF3C7`, Danger `#B91C1C` / `#FEE2E2`
- **Typography:** `Inter, system-ui, sans-serif`; scale `12px` / `14px` / `16px` / `20px` / `28px`.
- **Spacing & Radii:** `4px` base unit (`4, 8, 12, 16, 24, 32`); radii `6px` (inputs/buttons), `10px` (cards), `9999px` (pills).
- **Borders & Shadows:** `1px solid #E2E8F0`; subtle elevation `0 1px 2px rgba(15,23,42,0.05)`.
- **Breakpoints:** Mobile `< 768px` (tested at `380px`), Tablet `768px–1023px`, Desktop `>= 1024px`.
- **Interaction States:** Visible `2px solid #0284C7` focus ring, disabled `opacity: 0.5`, loading skeletons, explicit empty states.

---

## 8. Dependency Map & Recommended Implementation Sequence

1. **HTTP API Transport Layer (Prerequisite Blocker):** Expose `@driveflow/api` services over authenticated REST routes with pagination, DTO validation, and `AuthorizationService` guards.
2. **UI/UX Phase 2 — Design System & App Shell:** Centralize CSS tokens, responsive layout, auth/login flow, school/branch switcher, and role-based navigation.
3. **UI/UX Phase 3 — Core Operations (Admin/Front Desk):** Enquiries, Admissions + Touch Signature, Students/Guardians, Courses, Scheduling & Disruptions.
4. **UI/UX Phase 4 — Instructor & Fleet Execution:** Instructor Shifts/Sick Call, Fleet/Breakdowns, Live Session Execution (PIN, Checklists, SOS), Driving Progress.
5. **UI/UX Phase 5 — Theory, Licence & Tests:** Mock Tests, LL/DL Pipelines, Official Tests + `dueBeforeTest` Gate.
6. **UI/UX Phase 6 — Finance, Payroll, Notifications, Analytics & Migration:** GST Invoices, Receipts, Disbursements, Payroll/Deductions, Inbox, Exports, Migration Console.
