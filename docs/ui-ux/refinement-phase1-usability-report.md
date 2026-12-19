# DriveFlow — UI/UX Refinement Phase 1: Usability & Audit Report

> **Scope:** Assessment of the existing `apps/web` implementation prior to Phase 2 visual refinement.  
> **Code Changes in Phase 1:** None (audit and documentation only).

---

## 1. Existing Frontend Component & Route Summary

| File | Current Role |
| --- | --- |
| [apps/web/src/app-shell.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/app-shell.ts) | Single HTML/CSS/JS shell (`renderDriveFlowHtml()`) with 4 client-side tabs (`overview`, `pipelines`, `finance`, `notifications`) and 1 modal (`snapshot-modal`). |
| [apps/web/src/styles/mobile-first.css](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/styles/mobile-first.css) | Unused light-theme CSS tokens (`--dl-*`) for `380px` mobile-first layout. |
| [apps/web/src/context-shell.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/context-shell.ts) | `FrontendSessionContext` & `selectActiveBranch()` helper (not wired into `app-shell.ts`). |
| [apps/web/src/offline-queue.ts](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/apps/web/src/offline-queue.ts) | `OfflineRequestQueue` for `SOS_REQUEST` & `SESSION_NOTE`. |
| `apps/web/src/*-console.ts` / `*-portal.ts` | Typed page ID registries (`PHASE13_UI_PAGES`–`PHASE20_UI_PAGES`, `SCHOOL_SETTINGS_TABS`) with no rendered HTML views yet. |
| [scripts/serve.mjs](file:///c:/Users/Lenovo/OneDrive/문서/hack/DriveLog/scripts/serve.mjs) | Exposes `GET /`, `GET /api/dashboard`, `POST /api/notifications/mark-all-read`, `POST /api/snapshots`. |

---

## 2. Page-by-Page Usability & Gap Assessment

### A. Global Shell (Sidebar & Topbar in `app-shell.ts`)
- **[HIGH] No Mobile Navigation / Responsive Overflow:** `aside` has a fixed `width: 270px` with no `@media` breakpoint, drawer toggle, or hamburger menu; on `380px` mobile viewports it compresses `<main>` and causes horizontal overflow.
- **[HIGH] Topbar Bell Button Sync Bug:** Clicking `🔔 Inbox` in `<header>` calls `showTab('notifications')` without passing `btn`, so the sidebar active highlight stays stuck on the previous tab.
- **[HIGH] Missing Role Switcher / Auth Context:** No login state, active role indicator (Admin/Instructor/Student/Guardian), or branch selector UI wired to `FrontendSessionContext`.
- **[MEDIUM] Missing Breadcrumbs, Page Titles & Search:** No page header hierarchy (`Breadcrumb -> Title -> Description -> Primary Action`) and no global search bar.
- **[LOW] Visual Theme Mismatch & Emoji Icons:** `app-shell.ts` uses an inline dark theme (`#0f172a`/`#1e293b`) while `mobile-first.css` defines a light theme (`#ffffff`/`#e2e8f0`); sidebar/header rely on Unicode emojis (`📊`, `🪪`, `🧾`, `🔔`).

### B. Executive Overview (`#tab-overview`)
- **[HIGH] No Error Handling or Retry UI:** `loadDashboard()` has no `try/catch` or `if (!res.ok)` check — failed API calls leave cards permanently stuck on `Loading...` or `—`.
- **[MEDIUM] Hardcoded Date Preset Default & No Empty States:** `currentPreset` defaults to `THIS_MONTH` while `#preset-TODAY` has `class="btn active"` in initial HTML until `loadDashboard` completes; tables (`#income-table`, `#fleet-table`) render blank if arrays are empty.
- **[MEDIUM] Missing Branch Filter & Export Action:** No branch selector or CSV/PDF export trigger despite `Phase18AnalyticsService.exportReport` existing on the backend.
- **[LOW] Currency Formatting & Card Hierarchy:** Amounts render as raw strings (`INR 10000.00`) without locale thousand-separators (`INR 10,000.00`).

### C. LL / DL Pipelines & Tests (`#tab-pipelines`)
- **[HIGH] Summary Counts Only:** Only shows 3 aggregate numbers (`Total`, `Expiring LLs`, `DL Wait-Period Eligible`); lacks the actual application list, stage breakdown, and `DATE_REQUIRES_VERIFICATION` flags.
- **[MEDIUM] No Search, Filter, or Empty State:** Cannot filter by `LEARNER_LICENCE` vs `DRIVING_LICENCE` or search by student.

### D. GST Finance & Fleet Costs (`#tab-finance`)
- **[HIGH] Missing Invoices & Remittances:** Only displays the `Disbursement` table; no GST invoice list, `GovernmentFeeRemittance` status, or instalment schedule view.
- **[MEDIUM] No Empty State or Filters:** `#disbursement-table` shows an empty table header with no message when zero disbursements exist, and no status/type filter.

### E. Notification Inbox (`#tab-notifications`)
- **[MEDIUM] Missing Per-Item Read Toggle, Category Filter & Deep Links:** Users can only click `Mark All Read`; cannot mark a single item read, filter by `Unread`/`Urgent`, or click a notification's `deepLinkUrl`.
- **[MEDIUM] Missing Empty & Loading States:** No empty-inbox message when `notifications.length === 0`.
- **[LOW] Raw Timestamp Omission:** Notification `createdAtUtc` is not displayed in `#notif-table`.

### F. Share These Numbers Modal (`#snapshot-modal`)
- **[MEDIUM] Accessibility Gaps:** Missing `role="dialog"`, `aria-modal="true"`, Escape-key close, backdrop-click close, and focus trap.
- **[LOW] Missing Copy-to-Clipboard Action:** Users must manually highlight `<pre id="snapshot-text">` instead of clicking a `Copy Summary` button.

---

## 3. Priority Issue Summary

| Priority | Count | Key Issues |
| --- | --- | --- |
| **HIGH** | 6 | Fixed `270px` sidebar breaks mobile (`380px`); topbar Inbox button desyncs sidebar active state; no `fetch()` error handling; missing role/branch context; pipelines tab lacks application list; finance tab lacks invoices/remittances. |
| **MEDIUM** | 8 | Initial `TODAY` button active state mismatch; missing empty/loading states on tables; no search/filter/pagination; modal lacks ARIA/Escape/focus handling; notification list lacks per-item read & deep-link actions; missing breadcrumbs/page headers. |
| **LOW** | 4 | Dark vs. light theme conflict (`app-shell.ts` vs `mobile-first.css`); emoji icons; unformatted currency numbers; missing Copy button in snapshot modal & timestamps in inbox. |
