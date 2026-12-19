export function renderDriveFlowHtml() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DriveFlow — Driving School Management Platform</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-subtle: #f1f5f9;
      --nav-bg: #0f172a;
      --nav-hover: #1e293b;
      --nav-text: #e2e8f0;
      --nav-muted: #94a3b8;
      --primary: #0284c7;
      --primary-hover: #0369a1;
      --primary-soft: #e0f2fe;
      --text: #0f172a;
      --text-secondary: #475569;
      --text-muted: #64748b;
      --border: #e2e8f0;
      --success: #15803d;
      --success-bg: #dcfce7;
      --warning: #b45309;
      --warning-bg: #fef3c7;
      --danger: #b91c1c;
      --danger-bg: #fee2e2;
      --radius-sm: 6px;
      --radius-md: 10px;
      --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
      --shadow-md: 0 8px 24px rgba(15, 23, 42, 0.12);
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      min-height: 100vh;
      overflow-x: hidden;
    }
    button:focus-visible, input:focus-visible, select:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 2px;
    }
    /* Sidebar */
    aside.sidebar {
      width: 260px;
      background: var(--nav-bg);
      color: var(--nav-text);
      display: flex;
      flex-direction: column;
      padding: 16px 12px;
      gap: 12px;
      transition: width 0.2s ease, transform 0.2s ease;
      flex-shrink: 0;
      z-index: 40;
    }
    aside.sidebar.collapsed { width: 72px; }
    aside.sidebar.collapsed .nav-label,
    aside.sidebar.collapsed .nav-group-title,
    aside.sidebar.collapsed .brand-text,
    aside.sidebar.collapsed .school-pill-body { display: none; }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      font-size: 1.15rem;
      color: #ffffff;
      padding: 4px 8px;
    }
    .brand-mark {
      width: 30px; height: 30px; border-radius: 8px;
      background: var(--primary); color: #fff;
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 800; font-size: 0.95rem; flex-shrink: 0;
    }
    .school-pill {
      background: var(--nav-hover);
      border-radius: var(--radius-sm);
      padding: 10px 12px;
      font-size: 0.78rem;
      color: var(--nav-muted);
    }
    .school-pill strong { color: #ffffff; display: block; font-size: 0.84rem; margin-bottom: 2px; }
    .nav-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
    .nav-group-title {
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--nav-muted);
      padding: 12px 10px 4px;
      text-transform: uppercase;
    }
    .nav-btn {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 10px;
      background: transparent;
      border: none;
      color: var(--nav-text);
      padding: 9px 10px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-size: 0.86rem;
      font-weight: 500;
      text-align: left;
    }
    .nav-btn:hover { background: var(--nav-hover); color: #ffffff; }
    .nav-btn.active { background: var(--primary); color: #ffffff; font-weight: 600; }
    .nav-icon { width: 18px; text-align: center; flex-shrink: 0; }
    .drawer-backdrop {
      display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); z-index: 35;
    }
    .drawer-backdrop.open { display: block; }

    /* Main & Topbar */
    main.workspace { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    header.topbar {
      min-height: 60px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 24px;
      gap: 12px;
      flex-wrap: wrap;
    }
    .topbar-left, .topbar-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .breadcrumbs { font-size: 0.84rem; color: var(--text-muted); display: flex; align-items: center; gap: 6px; }
    .breadcrumbs strong { color: var(--text); }
    .search-input, .select-input, .text-input {
      height: 36px;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 0 10px;
      font-size: 0.85rem;
      background: var(--surface);
      color: var(--text);
    }
    .search-input { width: 220px; }
    .btn {
      height: 36px;
      padding: 0 14px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.84rem;
      font-weight: 500;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
    }
    .btn:hover:not(:disabled) { background: var(--surface-subtle); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .btn.primary { background: var(--primary); border-color: var(--primary); color: #ffffff; }
    .btn.primary:hover:not(:disabled) { background: var(--primary-hover); }
    .btn.danger { background: var(--danger-bg); border-color: #fecaca; color: var(--danger); }
    .btn.active { background: var(--primary-soft); border-color: var(--primary); color: var(--primary-hover); font-weight: 600; }
    .btn-sm { height: 28px; padding: 0 10px; font-size: 0.78rem; }
    .badge {
      background: var(--danger);
      color: #ffffff;
      font-size: 0.7rem;
      font-weight: 700;
      border-radius: 9999px;
      padding: 1px 6px;
    }

    /* Content & Page Header */
    .content { padding: 24px; max-width: 1360px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap;
    }
    .page-header h1 { margin: 0 0 4px; font-size: 1.45rem; font-weight: 700; }
    .page-header p { margin: 0; font-size: 0.88rem; color: var(--text-secondary); }
    .toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 18px;
      box-shadow: var(--shadow-sm);
    }
    .card h2, .card h3 { margin: 0 0 10px; font-size: 0.95rem; font-weight: 600; color: var(--text); }
    .kpi-label { font-size: 0.8rem; color: var(--text-muted); font-weight: 500; margin-bottom: 6px; }
    .kpi-value { font-size: 1.65rem; font-weight: 700; margin-bottom: 4px; }
    .sub { font-size: 0.8rem; color: var(--text-muted); }
    .text-success { color: var(--success); }
    .text-warning { color: var(--warning); }
    .text-danger { color: var(--danger); }

    /* Tables & Responsive Cards */
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    th, td { text-align: left; padding: 11px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
    th { font-size: 0.76rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); font-weight: 600; background: var(--surface-subtle); }
    tbody tr:hover { background: #f8fafc; }
    .pill {
      display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 9999px;
      font-size: 0.73rem; font-weight: 600; background: var(--surface-subtle); color: var(--text-secondary);
    }
    .pill.success { background: var(--success-bg); color: var(--success); }
    .pill.warning { background: var(--warning-bg); color: var(--warning); }
    .pill.danger { background: var(--danger-bg); color: var(--danger); }
    .pill.info { background: var(--primary-soft); color: var(--primary-hover); }

    /* Charts */
    .bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 0.82rem; }
    .bar-label { width: 130px; color: var(--text-secondary); flex-shrink: 0; }
    .bar-track { flex: 1; height: 10px; background: var(--surface-subtle); border-radius: 999px; overflow: hidden; }
    .bar-fill { height: 100%; background: var(--primary); border-radius: 999px; }
    .bar-val { width: 95px; text-align: right; font-weight: 600; }

    /* Calendar */
    .cal-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
    .cal-slot { border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 12px; background: var(--surface); display: flex; flex-direction: column; gap: 6px; }

    /* Banners, Empty States, Modals & Toasts */
    .error-banner {
      background: var(--danger-bg); border: 1px solid #fecaca; color: var(--danger);
      padding: 12px 16px; border-radius: var(--radius-sm); display: flex; justify-content: space-between; align-items: center;
    }
    .empty-state {
      text-align: center; padding: 32px 16px; color: var(--text-muted); font-size: 0.88rem;
    }
    .modal-backdrop {
      display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
      align-items: center; justify-content: center; z-index: 60; padding: 16px;
    }
    .modal-backdrop.open { display: flex; }
    .modal {
      background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md);
      padding: 22px; max-width: 520px; width: 100%; box-shadow: var(--shadow-md);
    }
    .form-group { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
    .form-group label { font-size: 0.82rem; font-weight: 600; color: var(--text-secondary); }
    .form-error { font-size: 0.78rem; color: var(--danger); margin-top: 2px; }
    pre {
      background: var(--surface-subtle); border: 1px solid var(--border); padding: 12px;
      border-radius: var(--radius-sm); white-space: pre-wrap; font-size: 0.82rem; color: var(--text);
    }
    .toast-stack { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 80; }
    .toast {
      background: var(--nav-bg); color: #ffffff; padding: 10px 16px; border-radius: var(--radius-sm);
      font-size: 0.84rem; box-shadow: var(--shadow-md);
    }
    .toast.error { background: var(--danger); }
    .toast.success { background: var(--success); }

    @media (max-width: 767px) {
      aside.sidebar {
        position: fixed; left: 0; top: 0; bottom: 0; transform: translateX(-100%); width: 260px;
      }
      aside.sidebar.mobile-open { transform: translateX(0); }
      header.topbar { padding: 8px 14px; }
      .search-input { width: 100%; }
      .content { padding: 14px; }
      .grid-2 { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="drawer-backdrop" id="drawer-backdrop" onclick="toggleMobileNav(false)"></div>

  <aside class="sidebar" id="sidebar" aria-label="Primary Navigation">
    <div class="brand">
      <span class="brand-mark">DF</span>
      <span class="brand-text">DriveFlow</span>
    </div>
    <div class="school-pill">
      <div class="school-pill-body">
        <strong>Apex Driving Academy</strong>
        <span>HQ Branch • Asia/Kolkata</span>
      </div>
    </div>
    <nav class="nav-scroll" id="sidebar-nav"></nav>
  </aside>

  <main class="workspace">
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn" id="nav-toggle" aria-label="Toggle navigation" onclick="handleNavToggle()">☰</button>
        <div class="breadcrumbs" id="breadcrumbs"><span>DriveFlow</span> / <strong>Dashboard</strong></div>
      </div>
      <div class="topbar-right">
        <input class="search-input" id="global-search" type="search" placeholder="Search students, vehicles, invoices..." aria-label="Global search" oninput="onGlobalSearch(this.value)" />
        <select class="select-input" id="role-select" aria-label="Switch user role" onchange="switchRole(this.value)">
          <option value="ADMIN">Role: Admin / Owner</option>
          <option value="INSTRUCTOR">Role: Instructor</option>
          <option value="STUDENT">Role: Student</option>
          <option value="PARENT">Role: Parent / Guardian</option>
        </select>
        <button class="btn" onclick="navigate('notifications')">
          🔔 <span class="badge" id="unread-badge">0</span>
        </button>
      </div>
    </header>

    <div class="content" id="main-content">
      <div class="empty-state">Loading DriveFlow workspace...</div>
    </div>
  </main>

  <!-- Create Enquiry Modal -->
  <div class="modal-backdrop" id="enquiry-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-modal-title">
    <div class="modal">
      <h2 id="enquiry-modal-title" style="margin-top:0;">New Prospect Enquiry</h2>
      <form id="enquiry-form" onsubmit="submitEnquiry(event)">
        <div class="form-group">
          <label for="enq-name">Full Name *</label>
          <input class="text-input" id="enq-name" required placeholder="e.g. Siddharth Rao" />
        </div>
        <div class="form-group">
          <label for="enq-phone">Phone (E.164 or 10-digit) *</label>
          <input class="text-input" id="enq-phone" required placeholder="+919876543210" />
        </div>
        <div class="form-group">
          <label for="enq-ll">Existing Licence Status</label>
          <select class="select-input" id="enq-ll">
            <option value="NONE">None (Needs LL + DL)</option>
            <option value="HAS_LL">Already Holds LL</option>
            <option value="HAS_DL">Already Holds DL (Refresher)</option>
          </select>
        </div>
        <div id="enq-form-error" class="form-error"></div>
        <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:14px;">
          <button type="button" class="btn" onclick="closeModal('enquiry-modal')">Cancel</button>
          <button type="submit" class="btn primary" id="enq-submit-btn">Save Enquiry</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Create Booking Modal -->
  <div class="modal-backdrop" id="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
    <div class="modal">
      <h2 id="booking-modal-title" style="margin-top:0;">Schedule Lesson</h2>
      <form id="booking-form" onsubmit="submitBooking(event)">
        <div class="form-group">
          <label for="bkg-student">Student *</label>
          <select class="select-input" id="bkg-student"></select>
        </div>
        <div class="form-group">
          <label for="bkg-date">Date & Start Time (UTC) *</label>
          <input class="text-input" id="bkg-date" type="datetime-local" value="2026-12-22T09:00" required />
        </div>
        <div id="bkg-form-error" class="form-error"></div>
        <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:14px;">
          <button type="button" class="btn" onclick="closeModal('booking-modal')">Cancel</button>
          <button type="submit" class="btn primary" id="bkg-submit-btn">Confirm Booking</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Share These Numbers Modal -->
  <div class="modal-backdrop" id="snapshot-modal" role="dialog" aria-modal="true" aria-labelledby="snapshot-modal-title">
    <div class="modal">
      <h2 id="snapshot-modal-title" style="margin-top:0;">Share These Numbers</h2>
      <p class="sub">Zero-PII read-only aggregate KPI snapshot (Phase 18).</p>
      <pre id="snapshot-text"></pre>
      <div class="sub" id="snapshot-link" style="margin-bottom:14px;"></div>
      <div style="display:flex; gap:8px; justify-content:flex-end;">
        <button type="button" class="btn" onclick="copySnapshotText()">Copy Summary</button>
        <button type="button" class="btn primary" onclick="closeModal('snapshot-modal')">Close</button>
      </div>
    </div>
  </div>

  <div class="toast-stack" id="toast-stack" aria-live="polite"></div>

  <script>
    const NAV_CONFIG = {
      ADMIN: [
        { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: '📊' }] },
        { group: 'School Operations', items: [
          { id: 'enquiries', label: 'Enquiries & Trials', icon: '📋' },
          { id: 'students', label: 'Students & Guardians', icon: '🎓' },
          { id: 'instructors', label: 'Instructors', icon: '🧑‍🏫' },
          { id: 'courses', label: 'Courses & Pricing', icon: '📘' },
        ]},
        { group: 'Resources', items: [
          { id: 'scheduling', label: 'Scheduling & Calendar', icon: '📅' },
          { id: 'fleet', label: 'Fleet & Vehicles', icon: '🚗' },
        ]},
        { group: 'Learning & Licensing', items: [
          { id: 'licence', label: 'Licence & Official Tests', icon: '🪪' },
        ]},
        { group: 'Finance', items: [
          { id: 'finance', label: 'GST Invoices & Disbursements', icon: '🧾' },
          { id: 'payroll', label: 'Instructor Payroll', icon: '💳' },
        ]},
        { group: 'Administration', items: [
          { id: 'notifications', label: 'Notifications', icon: '🔔' },
        ]},
      ],
      INSTRUCTOR: [
        { group: 'Instructor Workspace', items: [
          { id: 'dashboard', label: 'My Today & Overview', icon: '📊' },
          { id: 'scheduling', label: 'My Lesson Schedule', icon: '📅' },
          { id: 'students', label: 'Assigned Learners', icon: '🎓' },
          { id: 'fleet', label: 'Assigned Vehicles', icon: '🚗' },
          { id: 'payroll', label: 'My Payslips', icon: '💳' },
          { id: 'notifications', label: 'Notifications', icon: '🔔' },
        ]},
      ],
      STUDENT: [
        { group: 'Student Portal', items: [
          { id: 'dashboard', label: 'My Learning Hub', icon: '📊' },
          { id: 'scheduling', label: 'My Bookings & Self-Book', icon: '📅' },
          { id: 'courses', label: 'My Course', icon: '📘' },
          { id: 'finance', label: 'Fees & Receipts', icon: '🧾' },
          { id: 'notifications', label: 'Notifications', icon: '🔔' },
        ]},
      ],
      PARENT: [
        { group: 'Guardian Portal', items: [
          { id: 'dashboard', label: 'Linked Learner Summary', icon: '📊' },
          { id: 'scheduling', label: 'Upcoming Lessons', icon: '📅' },
          { id: 'finance', label: 'Payments & Receipts', icon: '🧾' },
          { id: 'notifications', label: 'Notifications', icon: '🔔' },
        ]},
      ],
    };

    let state = {
      role: 'ADMIN',
      page: 'dashboard',
      preset: 'THIS_MONTH',
      search: '',
      calView: 'WEEK',
      notifFilter: 'ALL',
      data: null,
      loading: true,
      error: null,
    };

    function toast(msg, type) {
      const el = document.createElement('div');
      el.className = 'toast ' + (type || '');
      el.textContent = msg;
      document.getElementById('toast-stack').appendChild(el);
      setTimeout(() => el.remove(), 3500);
    }

    function fmtMoney(currency, val) {
      const n = Number(val || 0);
      return (currency || 'INR') + ' ' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function pill(text, tone) {
      return '<span class="pill ' + (tone || '') + '">' + text + '</span>';
    }

    function openModal(id) {
      document.getElementById(id).classList.add('open');
    }

    function closeModal(id) {
      document.getElementById(id).classList.remove('open');
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['enquiry-modal', 'booking-modal', 'snapshot-modal'].forEach(closeModal);
        toggleMobileNav(false);
      }
    });

    function toggleMobileNav(open) {
      document.getElementById('sidebar').classList.toggle('mobile-open', open);
      document.getElementById('drawer-backdrop').classList.toggle('open', open);
    }

    function handleNavToggle() {
      if (window.innerWidth < 768) {
        const isOpen = document.getElementById('sidebar').classList.contains('mobile-open');
        toggleMobileNav(!isOpen);
      } else {
        document.getElementById('sidebar').classList.toggle('collapsed');
      }
    }

    function renderSidebar() {
      const groups = NAV_CONFIG[state.role] || NAV_CONFIG.ADMIN;
      const html = groups.map((g) =>
        '<div class="nav-group-title">' + g.group + '</div>' +
        g.items.map((it) =>
          '<button class="nav-btn ' + (state.page === it.id ? 'active' : '') + '" onclick="navigate(\\'' + it.id + '\\')">' +
          '<span class="nav-icon">' + it.icon + '</span><span class="nav-label">' + it.label + '</span></button>'
        ).join('')
      ).join('');
      document.getElementById('sidebar-nav').innerHTML = html;
    }

    function navigate(page) {
      state.page = page;
      toggleMobileNav(false);
      renderSidebar();
      renderPage();
    }

    function onGlobalSearch(val) {
      state.search = val.trim().toLowerCase();
      renderPage();
    }

    async function switchRole(role) {
      state.role = role;
      state.page = 'dashboard';
      await loadBootstrap();
    }

    async function changePreset(preset) {
      state.preset = preset;
      await loadBootstrap();
    }

    async function loadBootstrap() {
      state.loading = true;
      state.error = null;
      renderSidebar();
      renderPage();
      try {
        const res = await fetch('/api/bootstrap?role=' + encodeURIComponent(state.role) + '&preset=' + encodeURIComponent(state.preset));
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Failed to load workspace data');
        state.data = body;
        state.loading = false;
        document.getElementById('unread-badge').textContent = body.unreadCount || 0;
        const stuSel = document.getElementById('bkg-student');
        if (stuSel && body.students) {
          stuSel.innerHTML = body.students.map((s) => '<option value="' + s.id + '">' + s.fullName + '</option>').join('');
        }
        renderPage();
      } catch (err) {
        state.loading = false;
        state.error = err.message || 'Network error';
        renderPage();
      }
    }

    function renderPage() {
      const root = document.getElementById('main-content');
      const roleLabel = document.getElementById('role-select').selectedOptions[0]?.textContent || state.role;
      document.getElementById('breadcrumbs').innerHTML = '<span>DriveFlow</span> / <span>' + roleLabel + '</span> / <strong>' + state.page.toUpperCase() + '</strong>';

      if (state.loading) {
        root.innerHTML = '<div class="card"><div class="empty-state">Loading ' + state.page + '...</div></div>';
        return;
      }
      if (state.error) {
        root.innerHTML = '<div class="error-banner"><span>Error: ' + state.error + '</span><button class="btn btn-sm" onclick="loadBootstrap()">Retry</button></div>';
        return;
      }

      const d = state.data;
      const q = state.search;
      const match = (str) => !q || String(str || '').toLowerCase().includes(q);

      if (state.page === 'dashboard') {
        if (state.role === 'ADMIN') {
          const ov = d.overview;
          const ll = ov.passRates.llOnlineTheoryFirstAttempt;
          const dl = ov.passRates.dlPracticalFirstAttempt;
          const inc = ov.incomeBreakdown;
          const maxRev = Math.max(1, ...Object.values(inc.byCategory).map(Number));
          root.innerHTML =
            '<div class="page-header">' +
              '<div><h1>Executive Overview</h1><p>' + ov.dateRange.startDateIso + ' to ' + ov.dateRange.endDateIso + ' (' + ov.dateRange.schoolTimezone + ')</p></div>' +
              '<div class="toolbar">' +
                ['TODAY', 'THIS_WEEK', 'THIS_MONTH'].map((p) => '<button class="btn ' + (state.preset === p ? 'active' : '') + '" onclick="changePreset(\\'' + p + '\\')">' + p.replace('_', ' ') + '</button>').join('') +
                '<a class="btn" href="/api/export?role=ADMIN">⬇ Export CSV</a>' +
                '<button class="btn primary" onclick="shareSnapshot()">📤 Share These Numbers</button>' +
              '</div>' +
            '</div>' +
            '<div class="grid">' +
              '<div class="card"><div class="kpi-label">Active Students</div><div class="kpi-value">' + d.students.length + '</div><div class="sub">Pending Enquiries: ' + d.enquiries.length + '</div></div>' +
              '<div class="card"><div class="kpi-label">LL Official Theory (1st Attempt)</div><div class="kpi-value text-success">' + ll.displayLabel + '</div><div class="sub">Excluded: ' + ll.excludedCount + '</div></div>' +
              '<div class="card"><div class="kpi-label">DL Official Practical (1st Attempt)</div><div class="kpi-value text-success">' + dl.displayLabel + '</div><div class="sub">Excluded: ' + dl.excludedCount + '</div></div>' +
              '<div class="card"><div class="kpi-label">Operating Revenue (Excl. Govt Fees)</div><div class="kpi-value">' + fmtMoney(inc.currency, inc.totalSchoolOperatingRevenue) + '</div><div class="sub">GST: ' + fmtMoney(inc.currency, inc.totalTaxesCollected) + '</div></div>' +
              '<div class="card"><div class="kpi-label">Pass-Through Govt Fees</div><div class="kpi-value text-warning">' + fmtMoney(inc.currency, inc.governmentFeesCollected) + '</div><div class="sub">Pending Remittance: ' + fmtMoney(inc.currency, inc.governmentFeesPending) + '</div></div>' +
            '</div>' +
            '<div class="grid-2">' +
              '<div class="card"><h2>Income Breakdown by Product Type</h2>' +
                Object.entries(inc.byCategory).filter(([k]) => k !== 'GOVT_FEE').map(([k, v]) => {
                  const pct = Math.round((Number(v) / maxRev) * 100);
                  return '<div class="bar-row"><span class="bar-label">' + k.replace(/_/g, ' ') + '</span><div class="bar-track"><div class="bar-fill" style="width:' + pct + '%"></div></div><span class="bar-val">' + fmtMoney(inc.currency, v) + '</span></div>';
                }).join('') +
              '</div>' +
              '<div class="card"><h2>Fleet Running Cost & Breakdowns</h2>' +
                '<div class="table-wrap"><table><thead><tr><th>Vehicle</th><th>Cost / km</th><th>Disbursements</th><th>Breakdowns</th></tr></thead><tbody>' +
                ov.fleetRunningCosts.map((v) => {
                  const rb = ov.repeatBreakdowns.find((r) => r.vehicleId === v.vehicleId);
                  return '<tr><td><strong>' + v.registrationNumber + '</strong></td><td>' + (v.costPerKm ? fmtMoney(inc.currency, v.costPerKm) : 'N/A') + '</td><td>' + fmtMoney(inc.currency, v.expenseAndFineDisbursements) + '</td><td>' + pill(rb ? rb.breakdownCount : 0, (rb && rb.breakdownCount > 0) ? 'danger' : 'success') + '</td></tr>';
                }).join('') +
                '</tbody></table></div></div>' +
            '</div>';
          return;
        }

        if (state.role === 'INSTRUCTOR') {
          root.innerHTML =
            '<div class="page-header"><div><h1>Instructor Workspace</h1><p>Today\\'s lessons, assigned learners, vehicles & payout status.</p></div><button class="btn primary" onclick="navigate(\\'scheduling\\')">View Full Schedule</button></div>' +
            '<div class="grid">' +
              '<div class="card"><div class="kpi-label">Scheduled Lessons</div><div class="kpi-value">' + d.bookings.length + '</div><div class="sub">Assigned Learners: ' + d.students.length + '</div></div>' +
              '<div class="card"><div class="kpi-label">Latest Payroll Net</div><div class="kpi-value text-success">' + fmtMoney('INR', d.payrollBatch?.netPayableTotal || '0.00') + '</div><div class="sub">Batch: ' + (d.payrollBatch?.batchNumber || '—') + '</div></div>' +
              '<div class="card"><div class="kpi-label">Unread Alerts</div><div class="kpi-value">' + d.unreadCount + '</div></div>' +
            '</div>';
          return;
        }

        if (state.role === 'STUDENT') {
          const stu = d.students[0];
          root.innerHTML =
            '<div class="page-header"><div><h1>Welcome, ' + stu.fullName + '</h1><p>Your upcoming lessons, licence status, and fee receipts.</p></div><button class="btn primary" onclick="openModal(\\'booking-modal\\')">+ Self-Book Lesson</button></div>' +
            '<div class="grid">' +
              '<div class="card"><div class="kpi-label">My Bookings</div><div class="kpi-value">' + d.bookings.length + '</div><div class="sub">Course: ' + d.courses[0].name + '</div></div>' +
              '<div class="card"><div class="kpi-label">Licence Status</div><div class="kpi-value text-success">' + stu.existingLicenceStatus + '</div><div class="sub">' + (stu.existingLicenceNumber || 'No LL yet') + '</div></div>' +
              '<div class="card"><div class="kpi-label">Invoices & Receipts</div><div class="kpi-value">' + d.invoices.length + '</div><div class="sub">Receipts issued: ' + d.receipts.length + '</div></div>' +
            '</div>';
          return;
        }

        // PARENT
        root.innerHTML =
          '<div class="page-header"><div><h1>Guardian Portal</h1><p>Authorized overview for your linked learner(s) only.</p></div></div>' +
          '<div class="grid">' +
            '<div class="card"><div class="kpi-label">Linked Learner</div><div class="kpi-value">' + (d.students[0]?.fullName || 'None') + '</div><div class="sub">Licence: ' + (d.students[0]?.existingLicenceStatus || '—') + '</div></div>' +
            '<div class="card"><div class="kpi-label">Upcoming & Completed Lessons</div><div class="kpi-value">' + d.bookings.length + '</div></div>' +
            '<div class="card"><div class="kpi-label">Authorized Invoices</div><div class="kpi-value">' + d.invoices.length + '</div></div>' +
          '</div>';
        return;
      }

      if (state.page === 'enquiries') {
        const rows = (d.enquiries || []).filter((e) => match(e.fullName) || match(e.phoneE164));
        root.innerHTML =
          '<div class="page-header"><div><h1>Enquiries & Trials</h1><p>Manage prospect intake, licence status & follow-ups.</p></div><button class="btn primary" onclick="openModal(\\'enquiry-modal\\')">+ New Enquiry</button></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Source</th><th>Licence</th><th>Status</th></tr></thead><tbody>' +
          (rows.length ? rows.map((e) => '<tr><td><strong>' + e.fullName + '</strong></td><td>' + e.phoneE164 + '</td><td>' + e.source + '</td><td>' + e.existingLicenceStatus + '</td><td>' + pill(e.status, 'info') + '</td></tr>').join('') : '<tr><td colspan="5" class="empty-state">No enquiries match your search.</td></tr>') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'scheduling') {
        const rows = (d.bookings || []).filter((b) => match(b.id) || match(b.bookingType) || match(b.status));
        const canBook = state.role === 'ADMIN' || state.role === 'STUDENT';
        root.innerHTML =
          '<div class="page-header"><div><h1>Scheduling & Bookings</h1><p>Day / Week / Month schedule validated by Phase 9 entitlement ledger.</p></div>' +
            '<div class="toolbar">' +
              ['DAY', 'WEEK', 'MONTH'].map((v) => '<button class="btn ' + (state.calView === v ? 'active' : '') + '" onclick="state.calView=\\'' + v + '\\';renderPage()">' + v + '</button>').join('') +
              (canBook ? '<button class="btn primary" onclick="openModal(\\'booking-modal\\')">+ Book Lesson</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="card"><h3>Calendar View (' + state.calView + ')</h3><div class="cal-grid">' +
            (rows.length ? rows.map((b) => {
              const tone = b.status === 'COMPLETED' ? 'success' : b.status === 'CANCELLED' ? 'danger' : 'info';
              return '<div class="cal-slot"><div>' + pill(b.status, tone) + '</div><strong>' + b.bookingType.replace(/_/g, ' ') + '</strong><span class="sub">' + b.startAtUtc.slice(0, 16).replace('T', ' ') + ' UTC</span>' +
                (b.status === 'CONFIRMED' ? '<button class="btn btn-sm danger" onclick="cancelBooking(\\'' + b.id + '\\')">Cancel</button>' : '') +
              '</div>';
            }).join('') : '<div class="empty-state">No bookings found.</div>') +
          '</div></div>';
        return;
      }

      if (state.page === 'students') {
        const rows = (d.students || []).filter((s) => match(s.fullName) || match(s.phoneE164));
        root.innerHTML =
          '<div class="page-header"><div><h1>Students & Guardians</h1><p>Tenant-scoped learner profiles and existing licence records.</p></div></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Existing Licence</th><th>LL Number</th></tr></thead><tbody>' +
          rows.map((s) => '<tr><td><strong>' + s.fullName + '</strong></td><td>' + (s.phoneE164 || '—') + '</td><td>' + pill(s.existingLicenceStatus, 'info') + '</td><td>' + (s.existingLicenceNumber || '—') + '</td></tr>').join('') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'instructors') {
        root.innerHTML =
          '<div class="page-header"><div><h1>Instructors</h1><p>Operational profiles, qualifications & transmissions taught.</p></div></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Employee ID</th><th>Name</th><th>Categories</th><th>Status</th></tr></thead><tbody>' +
          (d.instructors || []).map((i) => '<tr><td>' + i.employeeId + '</td><td><strong>' + i.fullName + '</strong></td><td>' + i.vehicleCategoriesTaught.join(', ') + '</td><td>' + pill(i.operationalStatus, 'success') + '</td></tr>').join('') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'courses') {
        root.innerHTML =
          '<div class="page-header"><div><h1>Courses & Pricing</h1><p>Packages, standalone refresher products & licence track flags.</p></div></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Dual Control</th><th>Licence Track</th></tr></thead><tbody>' +
          (d.courses || []).map((c) => '<tr><td>' + c.code + '</td><td><strong>' + c.name + '</strong></td><td>' + c.productType + '</td><td>' + (c.requiresDualControl ? 'Required' : 'No') + '</td><td>' + (c.requiresLicenceTrack ? 'Yes' : 'No') + '</td></tr>').join('') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'fleet') {
        const rows = (d.vehicles || []).filter((v) => match(v.registrationNumber) || match(v.make) || match(v.model));
        root.innerHTML =
          '<div class="page-header"><div><h1>Fleet & Vehicles</h1><p>Dual-control road vehicles and operational status.</p></div></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Registration</th><th>Vehicle</th><th>Transmission</th><th>Dual Control</th><th>Status</th></tr></thead><tbody>' +
          rows.map((v) => '<tr><td><strong>' + v.registrationNumber + '</strong></td><td>' + v.make + ' ' + v.model + ' (' + v.year + ')</td><td>' + v.transmissionType + '</td><td>' + (v.hasDualControl ? pill('Dual Control', 'info') : 'No') + '</td><td>' + pill(v.operationalStatus, 'success') + '</td></tr>').join('') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'licence') {
        root.innerHTML =
          '<div class="page-header"><div><h1>Licence Pipelines & Official Tests</h1><p>Phase 13 LL/DL applications and Phase 14 official tests.</p></div></div>' +
          '<div class="grid-2">' +
            '<div class="card"><h3>LL & DL Applications</h3><div class="table-wrap"><table><thead><tr><th>Type</th><th>Category</th><th>Status</th></tr></thead><tbody>' +
            [...(d.llPipeline || []), ...(d.dlPipeline || [])].map((a) => '<tr><td>' + a.applicationType + '</td><td>' + a.vehicleCategory + '</td><td>' + pill(a.status, 'info') + '</td></tr>').join('') +
            '</tbody></table></div></div>' +
            '<div class="card"><h3>Official Tests</h3><div class="table-wrap"><table><thead><tr><th>Test Type</th><th>Attempt</th><th>Result</th></tr></thead><tbody>' +
            (d.officialTests || []).map((t) => '<tr><td>' + t.testType + '</td><td>#' + t.attemptNumber + '</td><td>' + pill(t.officialResult, t.officialResult === 'PASS' ? 'success' : 'warning') + '</td></tr>').join('') +
            '</tbody></table></div></div>' +
          '</div>';
        return;
      }

      if (state.page === 'finance') {
        root.innerHTML =
          '<div class="page-header"><div><h1>GST Invoices, Receipts & Disbursements</h1><p>Section A school fees + GST separated from Section B pass-through government fees.</p></div></div>' +
          '<div class="card"><h3>Invoices</h3><div class="table-wrap"><table><thead><tr><th>Invoice #</th><th>School Fees</th><th>GST Tax</th><th>Govt Fees (Pass-Through)</th><th>Grand Total</th><th>Status</th></tr></thead><tbody>' +
          (d.invoices || []).map((i) => '<tr><td><strong>' + i.invoiceNumber + '</strong></td><td>' + fmtMoney(i.currency, i.subtotalSchoolFees) + '</td><td>' + fmtMoney(i.currency, i.totalTaxAmount) + '</td><td>' + fmtMoney(i.currency, i.totalGovernmentFees) + '</td><td><strong>' + fmtMoney(i.currency, i.grandTotal) + '</strong></td><td>' + pill(i.status, 'success') + '</td></tr>').join('') +
          '</tbody></table></div></div>' +
          (d.disbursements ? '<div class="card"><h3>Outgoing Disbursements</h3><div class="table-wrap"><table><thead><tr><th>Number</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead><tbody>' +
            d.disbursements.map((x) => '<tr><td>' + x.disbursementNumber + '</td><td>' + x.disbursementType + '</td><td>' + fmtMoney(x.currency, x.amount) + '</td><td>' + pill(x.status, 'success') + '</td></tr>').join('') +
            '</tbody></table></div></div>' : '');
        return;
      }

      if (state.page === 'payroll') {
        const b = d.payrollBatch;
        root.innerHTML =
          '<div class="page-header"><div><h1>Payroll & Payslips</h1><p>Calculated from Phase 10 CompletedWorkRecord & Phase 7 Payout Agreements.</p></div></div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Batch</th><th>Period</th><th>Gross</th><th>Deductions</th><th>Net Payable</th><th>Status</th></tr></thead><tbody>' +
          (b ? '<tr><td><strong>' + b.batchNumber + '</strong></td><td>' + b.periodStart + ' to ' + b.periodEnd + '</td><td>' + fmtMoney(b.currency, b.grossTotal) + '</td><td>' + fmtMoney(b.currency, b.totalDeductions) + '</td><td><strong>' + fmtMoney(b.currency, b.netPayableTotal) + '</strong></td><td>' + pill(b.status, 'info') + '</td></tr>' : '') +
          '</tbody></table></div></div>';
        return;
      }

      if (state.page === 'notifications') {
        let rows = d.notifications || [];
        if (state.notifFilter === 'UNREAD') rows = rows.filter((n) => n.readStatus === 'UNREAD');
        if (state.notifFilter === 'URGENT') rows = rows.filter((n) => n.priority === 'URGENT');
        root.innerHTML =
          '<div class="page-header"><div><h1>Notification Inbox</h1><p>Separate delivery status & read status with role-safe deep links.</p></div>' +
            '<div class="toolbar">' +
              ['ALL', 'UNREAD', 'URGENT'].map((f) => '<button class="btn ' + (state.notifFilter === f ? 'active' : '') + '" onclick="state.notifFilter=\\'' + f + '\\';renderPage()">' + f + '</button>').join('') +
              '<button class="btn primary" onclick="markAllRead()">✓ Mark All Read</button>' +
            '</div>' +
          '</div>' +
          '<div class="card"><div class="table-wrap"><table><thead><tr><th>Priority</th><th>Title</th><th>Message</th><th>Timestamp</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
          (rows.length ? rows.map((n) => '<tr><td>' + pill(n.priority, n.priority === 'URGENT' ? 'danger' : 'info') + '</td><td><strong>' + n.title + '</strong></td><td>' + n.body + '</td><td class="sub">' + n.createdAtUtc.slice(0, 16).replace('T', ' ') + '</td><td>' + pill(n.readStatus, n.readStatus === 'UNREAD' ? 'warning' : 'success') + '</td><td>' + (n.readStatus === 'UNREAD' ? '<button class="btn btn-sm" onclick="markOneRead(\\'' + n.id + '\\')">Mark Read</button>' : '—') + '</td></tr>').join('') : '<tr><td colspan="6" class="empty-state">No notifications match filter.</td></tr>') +
          '</tbody></table></div></div>';
      }
    }

    async function submitEnquiry(e) {
      e.preventDefault();
      const btn = document.getElementById('enq-submit-btn');
      const errEl = document.getElementById('enq-form-error');
      errEl.textContent = '';
      btn.disabled = true;
      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: state.role,
            fullName: document.getElementById('enq-name').value,
            phone: document.getElementById('enq-phone').value,
            existingLicenceStatus: document.getElementById('enq-ll').value,
          }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Failed to save enquiry');
        closeModal('enquiry-modal');
        document.getElementById('enquiry-form').reset();
        toast('Enquiry created for ' + body.fullName, 'success');
        await loadBootstrap();
      } catch (err) {
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    }

    async function submitBooking(e) {
      e.preventDefault();
      const btn = document.getElementById('bkg-submit-btn');
      const errEl = document.getElementById('bkg-form-error');
      errEl.textContent = '';
      btn.disabled = true;
      try {
        const start = new Date(document.getElementById('bkg-date').value + ':00.000Z');
        const end = new Date(start.getTime() + 60 * 60_000);
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: state.role,
            studentId: document.getElementById('bkg-student').value,
            startAtUtc: start.toISOString(),
            endAtUtc: end.toISOString(),
          }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Booking rejected by server');
        closeModal('booking-modal');
        toast('Booking confirmed (' + body.id.slice(0, 10) + ')', 'success');
        await loadBootstrap();
      } catch (err) {
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    }

    async function cancelBooking(bookingId) {
      if (!confirm('Cancel this booking and release its entitlement credit?')) return;
      try {
        const res = await fetch('/api/bookings/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: state.role, bookingId }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || 'Cancellation failed');
        toast('Booking cancelled', 'success');
        await loadBootstrap();
      } catch (err) {
        toast(err.message, 'error');
      }
    }

    async function markOneRead(notificationId) {
      try {
        const res = await fetch('/api/notifications/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: state.role, notificationId }),
        });
        if (!res.ok) throw new Error('Failed to mark read');
        await loadBootstrap();
      } catch (err) {
        toast(err.message, 'error');
      }
    }

    async function markAllRead() {
      try {
        const res = await fetch('/api/notifications/mark-all-read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: state.role }),
        });
        if (!res.ok) throw new Error('Failed to mark all read');
        toast('All notifications marked read', 'success');
        await loadBootstrap();
      } catch (err) {
        toast(err.message, 'error');
      }
    }

    async function shareSnapshot() {
      try {
        const res = await fetch('/api/snapshots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role: state.role, preset: state.preset }),
        });
        const snap = await res.json();
        if (!res.ok) throw new Error(snap.error || 'Failed to create snapshot');
        document.getElementById('snapshot-text').textContent = snap.textSummary;
        document.getElementById('snapshot-link').textContent = 'Token: ' + snap.token + ' • Expires: ' + snap.expiresAtUtc;
        openModal('snapshot-modal');
      } catch (err) {
        toast(err.message, 'error');
      }
    }

    function copySnapshotText() {
      const txt = document.getElementById('snapshot-text').textContent;
      navigator.clipboard?.writeText(txt);
      toast('Summary copied to clipboard', 'success');
    }

    loadBootstrap();
  </script>
</body>
</html>`;
}
//# sourceMappingURL=app-shell.js.map