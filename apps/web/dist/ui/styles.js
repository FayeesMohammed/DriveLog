export const DRIVEFLOW_STYLES = `
  :root {
    --bg: #F8FAFC;
    --surface: #FFFFFF;
    --surface-subtle: #F1F5F9;
    --surface-hover: #F8FAFC;
    --nav-bg: #0F172A;
    --nav-hover: #1E293B;
    --nav-active: #0284C7;
    --nav-text: #E2E8F0;
    --nav-muted: #94A3B8;
    --primary: #0284C7;
    --primary-hover: #0369A1;
    --primary-soft: #E0F2FE;
    --indigo: #4F46E5;
    --indigo-soft: #EEF2FF;
    --text: #0F172A;
    --text-secondary: #475569;
    --text-muted: #64748B;
    --border: #E2E8F0;
    --border-strong: #CBD5E1;
    --success: #059669;
    --success-bg: #D1FAE5;
    --warning: #D97706;
    --warning-bg: #FEF3C7;
    --danger: #DC2626;
    --danger-bg: #FEE2E2;
    --info: #0284C7;
    --info-bg: #E0F2FE;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.04);
    --shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04);
    --shadow-md: 0 10px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.06);
    --shadow-lg: 0 20px 40px -10px rgba(15, 23, 42, 0.18);
    --transition: 150ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  }

  * { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: 'Inter', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    display: flex;
    min-height: 100vh;
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
  }

  .tabular { font-variant-numeric: tabular-nums; }

  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }

  /* Sidebar */
  aside.sidebar {
    width: 264px;
    background: var(--nav-bg);
    color: var(--nav-text);
    display: flex;
    flex-direction: column;
    padding: 16px 12px;
    gap: 10px;
    transition: width var(--transition), transform var(--transition);
    flex-shrink: 0;
    z-index: 40;
    border-right: 1px solid rgba(255, 255, 255, 0.06);
    position: sticky;
    top: 0;
    height: 100vh;
  }
  aside.sidebar.collapsed { width: 72px; }
  aside.sidebar.collapsed .nav-label,
  aside.sidebar.collapsed .nav-group-title,
  aside.sidebar.collapsed .brand-text,
  aside.sidebar.collapsed .school-pill-body,
  aside.sidebar.collapsed .nav-badge { display: none; }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 700;
    font-size: 1.12rem;
    letter-spacing: -0.02em;
    color: #FFFFFF;
    padding: 4px 8px;
  }
  .brand-mark {
    width: 32px; height: 32px; border-radius: 8px;
    background: linear-gradient(135deg, #0284C7, #4F46E5);
    color: #fff;
    display: inline-flex; align-items: center; justify-content: center;
    font-weight: 800; font-size: 0.92rem; flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(2, 132, 199, 0.4);
  }
  .school-pill {
    background: rgba(30, 41, 59, 0.85);
    border: 1px solid rgba(148, 163, 184, 0.14);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    font-size: 0.76rem;
    color: var(--nav-muted);
  }
  .school-pill strong { color: #FFFFFF; display: block; font-size: 0.84rem; margin-bottom: 2px; font-weight: 600; }
  .portal-tag {
    display: inline-block;
    font-size: 0.64rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #38BDF8;
    margin-bottom: 3px;
  }

  .nav-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; }
  .nav-scroll::-webkit-scrollbar { width: 4px; }
  .nav-scroll::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.25); border-radius: 4px; }

  .nav-group-title {
    font-size: 0.66rem;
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
    border: 1px solid transparent;
    color: var(--nav-text);
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.84rem;
    font-weight: 500;
    text-align: left;
    transition: background var(--transition), color var(--transition), border-color var(--transition);
    position: relative;
  }
  .nav-btn:hover { background: var(--nav-hover); color: #FFFFFF; }
  .nav-btn.active {
    background: rgba(2, 132, 199, 0.18);
    border-color: rgba(56, 189, 248, 0.35);
    color: #FFFFFF;
    font-weight: 600;
    box-shadow: 0 0 16px rgba(2, 132, 199, 0.18);
  }
  .nav-btn.active::before {
    content: "";
    position: absolute;
    left: 0; top: 6px; bottom: 6px; width: 3px;
    background: #38BDF8;
    border-radius: 0 3px 3px 0;
  }
  .nav-icon { width: 18px; text-align: center; flex-shrink: 0; font-size: 0.95rem; }
  .nav-label { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .nav-badge {
    background: #EF4444;
    color: #FFFFFF;
    font-size: 0.68rem;
    font-weight: 700;
    border-radius: 999px;
    padding: 1px 6px;
    font-variant-numeric: tabular-nums;
  }

  .drawer-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.52); z-index: 35;
    backdrop-filter: blur(2px);
  }
  .drawer-backdrop.open { display: block; }

  /* Main Workspace & Topbar */
  main.workspace { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  header.topbar {
    min-height: 60px;
    background: rgba(255, 255, 255, 0.92);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 24px;
    gap: 12px;
    position: sticky;
    top: 0;
    z-index: 30;
  }
  .topbar-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .topbar-right { display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; }
  .breadcrumbs { font-size: 0.82rem; color: var(--text-muted); display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  .breadcrumbs strong { color: var(--text); font-weight: 600; }

  /* Command Palette Trigger */
  .cmd-trigger {
    height: 36px;
    min-width: 250px;
    max-width: 340px;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 0 12px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--text-muted);
    font-size: 0.82rem;
    cursor: pointer;
    transition: border-color var(--transition), background var(--transition);
  }
  .cmd-trigger:hover { background: var(--surface); border-color: var(--border-strong); color: var(--text); }
  .kbd {
    font-family: inherit;
    font-size: 0.7rem;
    font-weight: 600;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 4px;
    padding: 1px 6px;
    color: var(--text-secondary);
  }

  .role-pill-wrap {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 2px 10px 2px 4px;
    height: 36px;
  }
  .role-avatar {
    width: 26px; height: 26px; border-radius: 999px;
    background: var(--primary); color: #fff;
    font-size: 0.72rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .role-select {
    border: none;
    background: transparent;
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--text);
    cursor: pointer;
    padding-right: 4px;
  }
  .role-select:focus { outline: none; }

  /* Notification Bell & Popover */
  .notif-wrap { position: relative; }
  .notif-popover {
    position: absolute;
    right: 0;
    top: 44px;
    width: 360px;
    max-width: calc(100vw - 24px);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    z-index: 50;
    display: none;
    flex-direction: column;
    overflow: hidden;
  }
  .notif-popover.open { display: flex; }
  .notif-pop-head {
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    font-size: 0.84rem; font-weight: 600;
  }
  .notif-pop-list { max-height: 320px; overflow-y: auto; }
  .notif-pop-item {
    padding: 11px 14px;
    border-bottom: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 4px;
    cursor: pointer;
    transition: background var(--transition);
  }
  .notif-pop-item:hover { background: var(--surface-subtle); }
  .notif-pop-item.unread { background: #F0F9FF; }
  .notif-pop-foot {
    padding: 10px 14px;
    background: var(--surface-subtle);
    display: flex; justify-content: space-between; align-items: center;
  }

  /* Controls */
  .search-input, .select-input, .text-input, .textarea-input {
    height: 36px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 0 10px;
    font-size: 0.84rem;
    font-family: inherit;
    background: var(--surface);
    color: var(--text);
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  .textarea-input { height: auto; min-height: 74px; padding: 8px 10px; resize: vertical; }
  .search-input:focus, .select-input:focus, .text-input:focus, .textarea-input:focus {
    border-color: var(--primary);
    box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.12);
    outline: none;
  }

  .btn {
    height: 36px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-family: inherit;
    font-size: 0.83rem;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    white-space: nowrap;
    text-decoration: none;
    transition: all var(--transition);
  }
  .btn:hover:not(:disabled) { background: var(--surface-subtle); border-color: var(--border-strong); }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn.primary { background: var(--primary); border-color: var(--primary); color: #FFFFFF; font-weight: 600; }
  .btn.primary:hover:not(:disabled) { background: var(--primary-hover); border-color: var(--primary-hover); }
  .btn.success { background: var(--success); border-color: var(--success); color: #FFFFFF; font-weight: 600; }
  .btn.danger { background: var(--danger-bg); border-color: #FECACA; color: var(--danger); font-weight: 600; }
  .btn.danger:hover:not(:disabled) { background: #FECACA; }
  .btn.ghost { border-color: transparent; background: transparent; }
  .btn.ghost:hover:not(:disabled) { background: var(--surface-subtle); }
  .btn.active { background: var(--primary-soft); border-color: var(--primary); color: var(--primary-hover); font-weight: 600; }
  .btn-sm { height: 28px; padding: 0 10px; font-size: 0.76rem; }

  .badge {
    background: var(--danger);
    color: #FFFFFF;
    font-size: 0.68rem;
    font-weight: 700;
    border-radius: 9999px;
    padding: 1px 6px;
    font-variant-numeric: tabular-nums;
  }
  .badge.hidden { display: none; }

  /* Content & Cards */
  .content { padding: 24px; max-width: 1400px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
  .page-header {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap;
  }
  .page-header h1 { margin: 0 0 4px; font-size: 1.45rem; font-weight: 700; letter-spacing: -0.02em; }
  .page-header p { margin: 0; font-size: 0.87rem; color: var(--text-secondary); }
  .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  .grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .grid-auto { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }

  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 18px;
    box-shadow: var(--shadow-xs);
    transition: box-shadow var(--transition), border-color var(--transition);
  }
  .card.interactive:hover { box-shadow: var(--shadow-sm); border-color: var(--border-strong); cursor: pointer; }
  .card h2, .card h3 { margin: 0 0 12px; font-size: 0.96rem; font-weight: 600; color: var(--text); letter-spacing: -0.01em; }
  .card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
  .card-head h2, .card-head h3 { margin: 0; }

  .kpi-label { font-size: 0.78rem; color: var(--text-muted); font-weight: 500; margin-bottom: 6px; display: flex; align-items: center; justify-content: space-between; }
  .kpi-value { font-size: 1.65rem; font-weight: 700; margin-bottom: 4px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
  .sub { font-size: 0.79rem; color: var(--text-muted); }
  .text-success { color: var(--success); }
  .text-warning { color: var(--warning); }
  .text-danger { color: var(--danger); }
  .text-primary { color: var(--primary); }

  /* Tabs & Filter Chips */
  .tabs-bar {
    display: flex; align-items: center; gap: 6px; flex-wrap: wrap;
    border-bottom: 1px solid var(--border); padding-bottom: 10px;
  }
  .tab-btn {
    height: 32px; padding: 0 12px; border-radius: var(--radius-sm);
    border: 1px solid transparent; background: transparent;
    color: var(--text-secondary); font-size: 0.82rem; font-weight: 500;
    cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    transition: all var(--transition);
  }
  .tab-btn:hover { background: var(--surface-subtle); color: var(--text); }
  .tab-btn.active { background: var(--primary-soft); color: var(--primary-hover); font-weight: 600; border-color: #BAE6FD; }
  .chip-count {
    background: rgba(15,23,42,0.08); border-radius: 999px; padding: 0 6px; font-size: 0.7rem; font-weight: 600;
  }

  /* Tables */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
  th, td { text-align: left; padding: 11px 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  th {
    font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em;
    color: var(--text-muted); font-weight: 600; background: var(--surface-subtle);
    white-space: nowrap;
  }
  th.sortable { cursor: pointer; user-select: none; }
  th.sortable:hover { color: var(--text); }
  tbody tr { transition: background var(--transition); }
  tbody tr:hover { background: #F8FAFC; }
  tbody tr.clickable { cursor: pointer; }
  tbody tr.clickable:hover { background: #F0F9FF; }

  .pill {
    display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px; border-radius: 9999px;
    font-size: 0.72rem; font-weight: 600; background: var(--surface-subtle); color: var(--text-secondary);
    white-space: nowrap;
  }
  .pill.success { background: var(--success-bg); color: #065F46; }
  .pill.warning { background: var(--warning-bg); color: #92400E; }
  .pill.danger { background: var(--danger-bg); color: #991B1B; }
  .pill.info { background: var(--info-bg); color: #075985; }
  .pill.indigo { background: var(--indigo-soft); color: #3730A3; }

  /* Progress & Stepper */
  .progress-track { width: 100%; height: 8px; background: var(--surface-subtle); border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, var(--primary), var(--indigo)); border-radius: 999px; transition: width 250ms ease; }
  .stepper { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .step-node {
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; position: relative;
  }
  .step-dot {
    width: 26px; height: 26px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface-subtle); color: var(--text-muted); border: 2px solid var(--border);
  }
  .step-node.done .step-dot { background: var(--success); color: #fff; border-color: var(--success); }
  .step-node.current .step-dot { background: var(--primary); color: #fff; border-color: var(--primary); box-shadow: 0 0 0 4px var(--primary-soft); }
  .step-label { font-size: 0.7rem; color: var(--text-secondary); line-height: 1.2; font-weight: 500; }

  /* Charts */
  .bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; font-size: 0.82rem; }
  .bar-label { width: 140px; color: var(--text-secondary); flex-shrink: 0; font-weight: 500; }
  .bar-track { flex: 1; height: 10px; background: var(--surface-subtle); border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, #0284C7, #4F46E5); border-radius: 999px; }
  .bar-val { width: 105px; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }

  /* Calendar */
  .cal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
  .cal-slot {
    border: 1px solid var(--border); border-radius: var(--radius-md); padding: 14px;
    background: var(--surface); display: flex; flex-direction: column; gap: 8px;
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  .cal-slot:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
  .cal-slot-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; padding-top: 8px; border-top: 1px solid var(--border); }

  /* Modals & Slide-Over Drawers */
  .modal-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.56);
    backdrop-filter: blur(2px);
    align-items: center; justify-content: center; z-index: 60; padding: 16px;
  }
  .modal-backdrop.open { display: flex; }
  .modal {
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    padding: 22px; max-width: 580px; width: 100%; max-height: 90vh; overflow-y: auto;
    box-shadow: var(--shadow-lg);
  }
  .modal.modal-lg { max-width: 740px; }
  .modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
  .modal-head h2 { margin: 0; font-size: 1.08rem; font-weight: 700; }

  .slide-drawer-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(2px); z-index: 55; justify-content: flex-end;
  }
  .slide-drawer-backdrop.open { display: flex; }
  .slide-drawer {
    width: 560px; max-width: 100vw; height: 100vh; background: var(--surface);
    border-left: 1px solid var(--border); box-shadow: var(--shadow-lg);
    display: flex; flex-direction: column;
  }
  .slide-drawer-head {
    padding: 18px 22px; border-bottom: 1px solid var(--border);
    display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  }
  .slide-drawer-body { padding: 20px 22px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 18px; }

  /* Command Palette */
  .cmd-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 12px; border-radius: var(--radius-sm); cursor: pointer;
    border: 1px solid transparent;
  }
  .cmd-item:hover, .cmd-item.selected { background: var(--primary-soft); border-color: #BAE6FD; }

  /* Forms & Signature Pad */
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .form-group { display: flex; flex-direction: column; gap: 5px; margin-bottom: 10px; }
  .form-group label { font-size: 0.8rem; font-weight: 600; color: var(--text-secondary); }
  .form-error { font-size: 0.78rem; color: var(--danger); margin-top: 2px; font-weight: 500; }
  .alert-box {
    padding: 10px 14px; border-radius: var(--radius-sm); font-size: 0.82rem;
    border: 1px solid var(--border); background: var(--surface-subtle);
  }
  .alert-box.warning { background: var(--warning-bg); border-color: #FDE68A; color: #92400E; }
  .alert-box.danger { background: var(--danger-bg); border-color: #FECACA; color: #991B1B; }
  .alert-box.success { background: var(--success-bg); border-color: #A7F3D0; color: #065F46; }
  .alert-box.info { background: var(--info-bg); border-color: #BAE6FD; color: #075985; }

  .sig-canvas {
    width: 100%; height: 130px; border: 1.5px dashed var(--border-strong);
    border-radius: var(--radius-sm); background: #FFFFFF; cursor: crosshair; touch-action: none;
  }

  .qr-dropzone {
    border: 2px dashed var(--border-strong); border-radius: var(--radius-md);
    padding: 20px; text-align: center; background: var(--surface-subtle);
    cursor: pointer; transition: border-color var(--transition), background var(--transition);
  }
  .qr-dropzone:hover { border-color: var(--primary); background: #F0F9FF; }
  .qr-preview-img { max-width: 210px; max-height: 210px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: #fff; padding: 6px; }

  pre {
    background: var(--surface-subtle); border: 1px solid var(--border); padding: 12px;
    border-radius: var(--radius-sm); white-space: pre-wrap; font-size: 0.82rem; color: var(--text);
  }

  .empty-state { text-align: center; padding: 36px 16px; color: var(--text-muted); font-size: 0.88rem; }

  /* Toasts */
  .toast-stack { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 90; }
  .toast {
    background: var(--nav-bg); color: #FFFFFF; padding: 11px 16px; border-radius: var(--radius-sm);
    font-size: 0.83rem; font-weight: 500; box-shadow: var(--shadow-md);
    display: flex; align-items: center; gap: 8px; max-width: 380px;
  }
  .toast.error { background: var(--danger); }
  .toast.success { background: var(--success); }

  /* Responsive */
  @media (max-width: 1180px) {
    .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 860px) {
    .grid-2 { grid-template-columns: 1fr; }
    .stepper { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 12px; }
  }
  @media (max-width: 767px) {
    aside.sidebar {
      position: fixed; left: 0; top: 0; bottom: 0; transform: translateX(-100%); width: 264px;
    }
    aside.sidebar.mobile-open { transform: translateX(0); }
    header.topbar { padding: 8px 14px; }
    .cmd-trigger { min-width: 140px; }
    .kbd { display: none; }
    .content { padding: 14px; }
    .grid-4, .grid-3, .form-grid { grid-template-columns: 1fr; }
  }

  /* Secure Login Portal */
  .auth-screen {
    position: fixed; inset: 0; z-index: 100;
    background: radial-gradient(circle at top right, #E0F2FE 0%, #F8FAFC 45%, #EEF2FF 100%);
    display: flex; align-items: center; justify-content: center; padding: 20px;
  }
  .auth-screen.hidden { display: none; }
  .auth-card {
    width: 100%; max-width: 440px; background: var(--surface);
    border: 1px solid var(--border); border-radius: var(--radius-lg);
    padding: 28px; box-shadow: var(--shadow-lg);
  }
  .portal-tabs {
    display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px;
    margin: 16px 0 18px; background: var(--surface-subtle); padding: 4px; border-radius: var(--radius-md);
  }
  .portal-tab-btn {
    border: none; background: transparent; padding: 8px 6px; border-radius: var(--radius-sm);
    font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); cursor: pointer;
    transition: all var(--transition);
  }
  .portal-tab-btn.active { background: var(--surface); color: var(--primary-hover); box-shadow: var(--shadow-xs); }

  /* Learner AI Driving Coach Floating Widget */
  .ai-fab {
    position: fixed; bottom: 24px; right: 24px; z-index: 75;
    height: 46px; padding: 0 18px; border-radius: 999px; border: none;
    background: linear-gradient(135deg, #0284C7, #4F46E5); color: #FFFFFF;
    font-weight: 600; font-size: 0.85rem; cursor: pointer;
    box-shadow: 0 10px 25px rgba(2, 132, 199, 0.35);
    display: inline-flex; align-items: center; gap: 8px;
  }
  .ai-fab:hover { transform: translateY(-1px); }
  .ai-chat-panel {
    position: fixed; bottom: 82px; right: 24px; z-index: 76;
    width: 380px; max-width: calc(100vw - 24px); height: 500px; max-height: 75vh;
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg); display: none; flex-direction: column; overflow: hidden;
  }
  .ai-chat-panel.open { display: flex; }
  .ai-chat-head {
    padding: 12px 16px; background: var(--nav-bg); color: #FFFFFF;
    display: flex; align-items: center; justify-content: space-between;
  }
  .ai-chat-body {
    flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px;
    background: var(--bg);
  }
  .ai-msg {
    max-width: 86%; padding: 9px 12px; border-radius: 10px; font-size: 0.83rem; line-height: 1.45;
    white-space: pre-wrap;
  }
  .ai-msg.user { align-self: flex-end; background: var(--primary); color: #FFFFFF; }
  .ai-msg.assistant { align-self: flex-start; background: var(--surface); border: 1px solid var(--border); color: var(--text); }
  .ai-chips { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 12px; border-top: 1px solid var(--border); background: var(--surface); }
  .ai-chip {
    font-size: 0.72rem; padding: 4px 8px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--surface-subtle); color: var(--text-secondary); cursor: pointer;
  }
  .ai-chip:hover { border-color: var(--primary); color: var(--primary-hover); }
  .ai-chat-foot { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--border); background: var(--surface); }
`;
//# sourceMappingURL=styles.js.map