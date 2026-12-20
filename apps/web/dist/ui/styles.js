import { CAR_LOADER_STYLES } from './car-loader.js';
import { DATETIME_PICKER_STYLES } from './datetime-picker.js';
export const DRIVEFLOW_STYLES = `
  :root {
    /* Light botanical surfaces (zero pure #FFFFFF) */
    --bg: #DCEADF;
    --bg-canvas: #DCEADF;
    --surface: #EBF3EE;
    --surface-card: #EBF3EE;
    --surface-elevated: #F2F8F4;
    --surface-subtle: #EBF3EE;
    --surface-muted: #CDE0D2;
    --nav-bg: #122D24;
    --nav-hover: #1A3B30;
    --nav-border: #1F4437;
    --nav-text: #E4F0E8;
    --nav-muted: #99B8AA;
    --pine-deep: #122D24;
    --primary: #E06D3B;
    --primary-hover: #C95B2B;
    --primary-bright: #E06D3B;
    --cyan-highlight: #F2C97D;
    --primary-soft: rgba(224, 109, 59, 0.14);
    --text: #14241E;
    --text-secondary: #3D5A4E;
    --text-muted: #5A776B;
    --border: #BDD2C3;
    --border-strong: #9EB9A6;
    --success: #157A5C;
    --success-bg: #D1EBDF;
    --warning: #B45309;
    --warning-bg: #F7E9CF;
    --danger: #C53030;
    --danger-bg: #F6DFDF;
    --neutral-bg: #CDE0D2;
    --info: #122D24;
    --info-bg: #D1EBDF;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --shadow-xs: 0 1px 2px rgba(18, 45, 36, 0.04);
    --shadow-sm: 0 2px 8px rgba(18, 45, 36, 0.07);
    --shadow-md: 0 10px 24px rgba(18, 45, 36, 0.11);
    --shadow-lg: 0 20px 42px rgba(18, 45, 36, 0.16);
    --transition: 170ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  ${CAR_LOADER_STYLES}
  ${DATETIME_PICKER_STYLES}

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  }

  * { box-sizing: border-box; }

  body {
    margin: 0;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    display: flex;
    min-height: 100vh;
    overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
    font-size: 14px;
    line-height: 1.5;
  }

  .tabular { font-variant-numeric: tabular-nums; }

  button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
    outline: 2px solid var(--primary-bright);
    outline-offset: 2px;
  }

  /* Signature Dark Automotive Sidebar */
  aside.sidebar {
    width: 258px;
    background: var(--nav-bg);
    color: var(--nav-text);
    display: flex;
    flex-direction: column;
    padding: 16px 12px;
    gap: 12px;
    transition: width var(--transition), transform var(--transition);
    flex-shrink: 0;
    z-index: 40;
    border-right: 1px solid var(--nav-border);
    position: sticky;
    top: 0;
    height: 100vh;
  }
  aside.sidebar.collapsed { width: 72px; }
  aside.sidebar.collapsed .nav-label,
  aside.sidebar.collapsed .nav-group-title,
  aside.sidebar.collapsed .brand-text,
  aside.sidebar.collapsed .school-pill-body,
  aside.sidebar.collapsed .nav-badge,
  aside.sidebar.collapsed .sidebar-user-meta { display: none; }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 600;
    font-size: 1.08rem;
    letter-spacing: -0.02em;
    color: #E6ECEE;
    padding: 4px 8px;
  }
  .brand-mark {
    width: 30px; height: 30px; border-radius: 7px;
    background: #17272E;
    border: 1px solid var(--nav-border);
    color: var(--cyan-highlight);
    display: inline-flex; align-items: center; justify-content: center;
    font-weight: 700; font-size: 0.85rem; flex-shrink: 0;
  }
  .school-pill {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--nav-border);
    border-radius: var(--radius-md);
    padding: 10px 12px;
    font-size: 0.75rem;
    color: var(--nav-muted);
  }
  .school-pill strong { color: #E6ECEE; display: block; font-size: 0.82rem; margin-bottom: 1px; font-weight: 600; }
  .portal-tag {
    display: inline-block;
    font-size: 0.64rem;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--cyan-highlight);
    margin-bottom: 3px;
  }

  .nav-scroll { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; padding-right: 2px; }
  .nav-scroll::-webkit-scrollbar { width: 4px; }
  .nav-scroll::-webkit-scrollbar-thumb { background: var(--nav-border); border-radius: 4px; }

  .nav-group-title {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #6B8089;
    padding: 14px 10px 4px;
    text-transform: uppercase;
  }
  .nav-btn {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    background: transparent;
    border: none;
    color: var(--nav-muted);
    padding: 8px 10px;
    border-radius: var(--radius-sm);
    cursor: pointer;
    font-size: 0.84rem;
    font-weight: 500;
    text-align: left;
    transition: background var(--transition), color var(--transition);
    position: relative;
  }
  .nav-btn:hover { background: var(--nav-hover); color: #E6ECEE; }
  .nav-btn.active {
    background: var(--nav-hover);
    color: #E6ECEE;
    font-weight: 600;
  }
  .nav-btn.active::before {
    content: "";
    position: absolute;
    left: 0; top: 5px; bottom: 5px; width: 3px;
    background: var(--cyan-highlight);
    border-radius: 0 3px 3px 0;
  }
  .nav-icon { width: 18px; text-align: center; flex-shrink: 0; font-size: 0.92rem; }
  .nav-label { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .nav-badge {
    background: var(--danger);
    color: var(--surface-elevated);
    font-size: 0.68rem;
    font-weight: 600;
    border-radius: 999px;
    padding: 1px 6px;
    font-variant-numeric: tabular-nums;
  }

  .sidebar-user-card {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    border-radius: var(--radius-md);
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid var(--nav-border);
  }
  .sidebar-user-avatar {
    width: 30px; height: 30px; border-radius: 999px;
    background: #17272E; border: 1px solid var(--primary-bright); color: var(--cyan-highlight);
    font-size: 0.72rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
  }
  .sidebar-user-meta { min-width: 0; flex: 1; }
  .sidebar-user-name { font-size: 0.8rem; font-weight: 600; color: #E6ECEE; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sidebar-user-role { font-size: 0.7rem; color: var(--nav-muted); }

  .drawer-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(16, 27, 32, 0.45); z-index: 35;
  }
  .drawer-backdrop.open { display: block; }

  /* Main Workspace & Topbar */
  main.workspace { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  header.topbar {
    height: 60px;
    background: var(--surface);
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    gap: 12px;
    position: sticky;
    top: 0;
    z-index: 30;
  }
  .topbar-left { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .topbar-right { display: flex; align-items: center; gap: 10px; flex-wrap: nowrap; }
  .breadcrumbs { font-size: 0.8125rem; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  .breadcrumbs strong { color: var(--text); font-weight: 600; }

  /* Command Palette Trigger */
  .cmd-trigger {
    height: 36px;
    min-width: 240px;
    max-width: 320px;
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 0 12px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    color: var(--text-secondary);
    font-size: 0.8125rem;
    cursor: pointer;
    transition: border-color var(--transition), background var(--transition);
  }
  .cmd-trigger:hover { background: var(--surface); border-color: var(--border-strong); color: var(--text); }
  .kbd {
    font-family: inherit;
    font-size: 0.68rem;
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
    gap: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 999px;
    padding: 2px 12px 2px 4px;
    height: 34px;
  }
  .role-avatar {
    width: 24px; height: 24px; border-radius: 999px;
    background: var(--nav-bg); color: var(--cyan-highlight);
    font-size: 0.68rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
  }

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
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    z-index: 50;
    display: none;
    flex-direction: column;
    overflow: hidden;
  }
  .notif-popover.open { display: flex; }
  .notif-pop-head {
    padding: 12px 16px;
    border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between;
    font-size: 0.84rem; font-weight: 600;
  }
  .notif-pop-list { max-height: 320px; overflow-y: auto; }
  .notif-pop-item {
    padding: 12px 16px;
    border-bottom: 1px solid var(--border);
    display: flex; flex-direction: column; gap: 4px;
    cursor: pointer;
    transition: background var(--transition);
  }
  .notif-pop-item:hover { background: var(--bg); }
  .notif-pop-item.unread { background: var(--primary-soft); }
  .notif-pop-foot {
    padding: 10px 16px;
    background: var(--bg);
    display: flex; justify-content: space-between; align-items: center;
  }

  /* Controls & Autofill Fix */
  .search-input, .select-input, .text-input, .textarea-input {
    height: 36px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    padding: 0 11px;
    font-size: 0.84rem;
    font-family: inherit;
    background: var(--surface-elevated);
    color: var(--text);
    transition: border-color var(--transition), box-shadow var(--transition);
  }
  input:-webkit-autofill,
  input:-webkit-autofill:hover,
  input:-webkit-autofill:focus,
  textarea:-webkit-autofill,
  select:-webkit-autofill {
    -webkit-box-shadow: 0 0 0 1000px #F2F8F4 inset !important;
    -webkit-text-fill-color: #14241E !important;
    caret-color: #14241E;
    transition: background-color 5000s ease-in-out 0s;
  }
  .textarea-input { height: auto; min-height: 76px; padding: 8px 11px; resize: vertical; }
  .search-input:focus, .select-input:focus, .text-input:focus, .textarea-input:focus {
    border-color: var(--pine-deep);
    box-shadow: 0 0 0 3px rgba(18, 45, 36, 0.14);
    outline: none;
  }

  .btn {
    height: 36px;
    padding: 0 14px;
    border-radius: var(--radius-sm);
    border: 1px solid var(--border-strong);
    background: var(--surface-muted);
    color: var(--text);
    font-family: inherit;
    font-size: 0.825rem;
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
  .btn:hover:not(:disabled) { background: var(--surface-elevated); border-color: var(--pine-deep); }
  .btn:active:not(:disabled) { transform: translateY(0.5px); }
  .btn:disabled { opacity: 0.55; cursor: not-allowed; }
  .btn.primary { background: var(--primary); border-color: var(--primary); color: var(--surface-elevated); font-weight: 600; }
  .btn.primary:hover:not(:disabled) { background: var(--primary-hover); border-color: var(--primary-hover); }
  .btn.pine { background: var(--pine-deep); border-color: var(--pine-deep); color: var(--surface-elevated); font-weight: 600; }
  .btn.pine:hover:not(:disabled) { background: var(--nav-hover); border-color: var(--nav-hover); }
  .btn.success { background: var(--success); border-color: var(--success); color: var(--surface-elevated); font-weight: 600; }
  .btn.danger { background: var(--danger-bg); border-color: #E2A3A3; color: var(--danger); font-weight: 600; }
  .btn.danger:hover:not(:disabled) { background: #EED0D0; border-color: var(--danger); }
  .btn.ghost { border-color: transparent; background: transparent; }
  .btn.ghost:hover:not(:disabled) { background: var(--surface-muted); }
  .btn.active { background: var(--surface-elevated); border-color: var(--pine-deep); color: var(--text); font-weight: 600; }
  .btn-sm { height: 30px; padding: 0 10px; font-size: 0.76rem; }

  .badge {
    background: var(--danger);
    color: var(--surface-elevated);
    font-size: 0.68rem;
    font-weight: 600;
    border-radius: 9999px;
    padding: 1px 6px;
    font-variant-numeric: tabular-nums;
  }
  .badge.hidden { display: none; }

  /* Content & Cards */
  .content { padding: 24px 28px; max-width: 1380px; width: 100%; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
  .page-header {
    display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap;
  }
  .page-header h1 { margin: 0 0 4px; font-size: 1.45rem; font-weight: 600; letter-spacing: -0.02em; color: var(--text); }
  .page-header p { margin: 0; font-size: 0.875rem; color: var(--text-secondary); }
  .toolbar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  .grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  .grid-auto { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 16px; }

  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 20px;
    transition: border-color var(--transition);
  }
  .card.interactive:hover { border-color: rgba(20, 24, 26, 0.25); cursor: pointer; }
  .card h2, .card h3 { margin: 0 0 12px; font-size: 0.95rem; font-weight: 600; color: var(--text); letter-spacing: -0.015em; }
  .card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
  .card-head h2, .card-head h3 { margin: 0; }

  .kpi-label { font-size: 0.78rem; color: var(--text-secondary); font-weight: 500; margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between; }
  .kpi-value { font-size: 1.65rem; font-weight: 600; margin-bottom: 4px; letter-spacing: -0.025em; font-variant-numeric: tabular-nums; color: var(--text); }
  .sub { font-size: 0.79rem; color: var(--text-secondary); }
  .text-success { color: var(--success); }
  .text-warning { color: var(--warning); }
  .text-danger { color: var(--danger); }
  .text-primary { color: var(--primary); }

  /* Segmented Control Pill Track */
  .tabs-bar {
    display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap;
    background: var(--surface-muted); padding: 4px; border-radius: var(--radius-md);
    border: 1px solid var(--border); align-self: flex-start;
  }
  .tab-btn {
    height: 30px; padding: 0 12px; border-radius: var(--radius-sm);
    border: 1px solid transparent; background: transparent;
    color: var(--text-secondary); font-size: 0.8rem; font-weight: 500;
    cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
    transition: all var(--transition);
  }
  .tab-btn:hover:not(:disabled) { color: var(--text); }
  .tab-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .tab-btn.active { background: var(--surface); color: var(--text); font-weight: 600; border-color: var(--border); }
  .chip-count {
    background: var(--surface-muted); border-radius: 999px; padding: 0 6px; font-size: 0.7rem; font-weight: 600; color: var(--text-secondary);
  }

  /* Tables */
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
  th, td { text-align: left; padding: 12px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  th {
    font-size: 0.71rem; text-transform: uppercase; letter-spacing: 0.05em;
    color: var(--text-secondary); font-weight: 600; background: var(--bg);
    white-space: nowrap; position: sticky; top: 0;
  }
  tbody tr { transition: background var(--transition); }
  tbody tr:hover { background: var(--bg); }
  tbody tr.clickable { cursor: pointer; }
  tbody tr.clickable:hover { background: var(--primary-soft); }

  .pill {
    display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 9999px;
    font-size: 0.72rem; font-weight: 600; background: var(--neutral-bg); color: var(--text-secondary);
    white-space: nowrap;
  }
  .pill::before {
    content: ""; width: 5px; height: 5px; border-radius: 999px; background: currentColor; opacity: 0.85;
  }
  .pill.success { background: var(--success-bg); color: var(--success); }
  .pill.warning { background: var(--warning-bg); color: var(--warning); }
  .pill.danger { background: var(--danger-bg); color: var(--danger); }
  .pill.info { background: var(--primary-soft); color: var(--primary); }
  .pill.indigo { background: var(--neutral-bg); color: var(--text); }

  /* Progress & Road-Styled 7-Stage Stepper */
  .progress-track { width: 100%; height: 7px; background: var(--surface-muted); border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: var(--primary-bright); border-radius: 999px; transition: width 220ms ease; }
  .stepper { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; margin-top: 10px; position: relative; }
  .step-node {
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; position: relative;
  }
  .step-node::after {
    content: ""; position: absolute; top: 13px; left: 50%; width: 100%; height: 2px;
    background: var(--border-strong); z-index: 0;
  }
  .step-node:last-child::after { display: none; }
  .step-node.done::after { background: var(--primary-bright); }
  .step-dot {
    width: 26px; height: 26px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;
    display: flex; align-items: center; justify-content: center;
    background: var(--surface-muted); color: var(--text-secondary); border: 1.5px solid var(--border-strong);
    position: relative; z-index: 1;
  }
  .step-node.done .step-dot { background: var(--primary-bright); color: var(--surface-elevated); border-color: var(--primary-bright); }
  .step-node.current .step-dot { background: var(--nav-bg); color: var(--cyan-highlight); border-color: var(--cyan-highlight); box-shadow: 0 0 0 3px var(--primary-soft); }
  .step-label { font-size: 0.7rem; color: var(--text-secondary); line-height: 1.25; font-weight: 500; }

  /* Charts */
  .bar-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; font-size: 0.82rem; }
  .bar-label { width: 145px; color: var(--text-secondary); flex-shrink: 0; font-weight: 500; }
  .bar-track { flex: 1; height: 8px; background: var(--surface-muted); border-radius: 999px; overflow: hidden; }
  .bar-fill { height: 100%; background: var(--primary-bright); border-radius: 999px; transition: width 220ms ease-out; }
  .bar-val { width: 105px; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; color: var(--text); }

  /* Calendar */
  .cal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(265px, 1fr)); gap: 12px; }
  .cal-slot {
    border: 1px solid var(--border); border-radius: var(--radius-md); padding: 14px;
    background: var(--surface); display: flex; flex-direction: column; gap: 8px;
    transition: border-color var(--transition);
  }
  .cal-slot:hover { border-color: rgba(20, 24, 26, 0.25); }
  .cal-slot-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--border); }

  /* Floating GPS Overlay */
  .gps-map-frame { position: relative; border: 1px solid var(--border); border-radius: var(--radius-lg); overflow: hidden; background: var(--surface); }
  .gps-float-card {
    position: absolute; bottom: 16px; left: 16px; z-index: 400;
    background: rgba(16, 27, 32, 0.94); color: #E6ECEE;
    border: 1px solid var(--nav-border); border-radius: var(--radius-md);
    padding: 12px 14px; min-width: 240px; max-width: 310px;
    box-shadow: var(--shadow-md);
  }

  /* Modals & Slide-Over Drawers */
  .modal-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(16, 27, 32, 0.45);
    align-items: center; justify-content: center; z-index: 60; padding: 16px;
  }
  .modal-backdrop.open { display: flex; }
  .modal {
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    padding: 24px; max-width: 580px; width: 100%; max-height: 90vh; overflow-y: auto;
    box-shadow: var(--shadow-lg);
  }
  .modal.modal-lg { max-width: 740px; }
  .modal-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
  .modal-head h2 { margin: 0; font-size: 1.05rem; font-weight: 600; color: var(--text); }

  .slide-drawer-backdrop {
    display: none; position: fixed; inset: 0; background: rgba(16, 27, 32, 0.4);
    z-index: 55; justify-content: flex-end;
  }
  .slide-drawer-backdrop.open { display: flex; }
  .slide-drawer {
    width: 540px; max-width: 100vw; height: 100vh; background: var(--surface);
    border-left: 1px solid var(--border); box-shadow: var(--shadow-lg);
    display: flex; flex-direction: column;
  }
  .slide-drawer-head {
    padding: 18px 24px; border-bottom: 1px solid var(--border);
    display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  }
  .slide-drawer-body { padding: 20px 24px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 16px; }

  /* Command Palette */
  .cmd-item {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 10px 12px; border-radius: var(--radius-sm); cursor: pointer;
    border: 1px solid transparent;
  }
  .cmd-item:hover, .cmd-item.selected { background: var(--primary-soft); border-color: #99E2D8; }

  /* Forms & Signature Pad */
  .form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .form-group { display: flex; flex-direction: column; gap: 5px; margin-bottom: 12px; }
  .form-group label { font-size: 0.78rem; font-weight: 600; color: var(--text-secondary); }
  .form-error { font-size: 0.78rem; color: var(--danger); margin-top: 2px; font-weight: 500; }
  .alert-box {
    padding: 11px 14px; border-radius: var(--radius-sm); font-size: 0.82rem;
    border: 1px solid var(--border); background: var(--bg); color: var(--text-secondary);
  }
  .alert-box.warning { background: var(--warning-bg); border-color: #FDE68A; color: var(--warning); }
  .alert-box.danger { background: var(--danger-bg); border-color: #FECACA; color: var(--danger); }
  .alert-box.success { background: var(--success-bg); border-color: #A7F3D0; color: var(--success); }
  .alert-box.info { background: var(--primary-soft); border-color: #99E2D8; color: var(--primary-hover); }

  .sig-canvas {
    width: 100%; height: 130px; border: 1.5px dashed var(--border-strong);
    border-radius: var(--radius-sm); background: var(--surface-elevated); cursor: crosshair; touch-action: none;
  }

  .qr-dropzone {
    border: 1.5px dashed var(--border-strong); border-radius: var(--radius-md);
    padding: 20px; text-align: center; background: var(--bg);
    cursor: pointer; transition: border-color var(--transition), background var(--transition);
  }
  .qr-dropzone:hover { border-color: var(--primary-bright); background: var(--primary-soft); }
  .qr-preview-img { max-width: 210px; max-height: 210px; border-radius: var(--radius-sm); border: 1px solid var(--border); background: var(--surface-elevated); padding: 6px; }

  pre {
    background: var(--bg); border: 1px solid var(--border); padding: 12px;
    border-radius: var(--radius-sm); white-space: pre-wrap; font-size: 0.82rem; color: var(--text);
  }

  .empty-state {
    text-align: center; padding: 36px 16px; color: var(--text-secondary); font-size: 0.86rem;
  }

  /* Toasts */
  .toast-stack { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 90; }
  .toast {
    background: var(--nav-bg); color: #E6ECEE; padding: 11px 16px; border-radius: var(--radius-sm);
    font-size: 0.82rem; font-weight: 500; box-shadow: var(--shadow-md);
    display: flex; align-items: center; gap: 8px; max-width: 380px;
    border-left: 3px solid var(--cyan-highlight);
  }
  .toast.error { border-left-color: var(--danger); }
  .toast.success { border-left-color: var(--primary-bright); }

  /* Unified Frosted Auth Canvas over POV Sunrise Road (ZERO Orange on Auth) */
  .auth-screen {
    position: fixed; inset: 0; z-index: 100;
    background: var(--bg);
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-gutter: stable;
    display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
    padding: 28px 20px 44px;
  }
  .auth-screen.hidden { display: none; }
  #auth-pov-canvas {
    position: fixed; inset: 0; width: 100%; height: 100%;
    z-index: 0; pointer-events: none;
  }
  .auth-hero-seamless {
    position: relative; z-index: 1;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    gap: 6px; margin: auto 0 14px;
  }
  .auth-wordmark {
    display: inline-flex; align-items: center; gap: 10px;
    font-size: 1.55rem; font-weight: 700; letter-spacing: -0.025em; color: var(--pine-deep);
  }
  .auth-card {
    position: relative; z-index: 1;
    width: 100%; max-width: 480px;
    margin-bottom: auto;
    background: rgba(235, 243, 238, 0.86);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border: 1px solid rgba(158, 185, 166, 0.65);
    border-radius: var(--radius-lg);
    padding: 26px; box-shadow: var(--shadow-lg);
    transition: max-width var(--transition);
  }
  .auth-card.wide { max-width: 620px; }
  /* DriveLog Homepage (over POV Sunrise Road, Deep Botanical Pine CTAs) */
  .home-shell {
    position: relative; z-index: 1; width: 100%; max-width: 1060px;
    display: flex; flex-direction: column; gap: 28px; padding: 8px 0 24px;
  }
  .home-nav {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    padding: 12px 18px; border-radius: var(--radius-lg);
    background: rgba(235, 243, 238, 0.82); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border: 1px solid rgba(158, 185, 166, 0.65);
  }
  .home-hero {
    text-align: center; padding: 40px 28px; border-radius: var(--radius-lg);
    background: rgba(235, 243, 238, 0.84); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
    border: 1px solid rgba(158, 185, 166, 0.65); box-shadow: var(--shadow-lg);
    display: flex; flex-direction: column; align-items: center; gap: 14px;
  }
  .home-hero h1 {
    margin: 0; font-size: clamp(1.75rem, 3.2vw, 2.5rem); font-weight: 700;
    letter-spacing: -0.03em; color: var(--pine-deep); line-height: 1.15; max-width: 720px;
  }
  .home-hero p {
    margin: 0; font-size: 0.98rem; color: var(--text-secondary); max-width: 620px;
  }
  .home-pillars {
    display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px;
  }
  .home-pillar-card {
    padding: 20px; border-radius: var(--radius-lg);
    background: rgba(235, 243, 238, 0.84); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(158, 185, 166, 0.65); box-shadow: var(--shadow-sm);
  }
  .home-pillar-card h3 { margin: 0 0 6px; font-size: 0.95rem; color: var(--pine-deep); }
  .home-pillar-card p { margin: 0; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5; }
  @media (max-width: 780px) {
    .home-pillars { grid-template-columns: 1fr; }
  }
  .auth-screen .btn.primary {
    background: var(--pine-deep); border-color: var(--pine-deep); color: var(--surface-elevated);
  }
  .auth-screen .btn.primary:hover:not(:disabled) {
    background: var(--nav-hover); border-color: var(--nav-hover);
  }
  .auth-screen .signup-choice-btn:hover { border-color: var(--pine-deep); background: var(--surface-elevated); }
  .auth-screen .signup-choice-btn.active {
    border-color: var(--pine-deep); background: var(--surface-muted);
    box-shadow: 0 0 0 1px var(--pine-deep);
  }
  .auth-screen .school-select-card:hover { border-color: var(--pine-deep); }
  .auth-screen .school-select-card.selected {
    border-color: var(--pine-deep); background: var(--surface-muted);
    box-shadow: 0 0 0 1px var(--pine-deep);
  }
  .auth-mode-tabs {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px;
    margin-bottom: 18px; background: var(--surface-muted); padding: 4px; border-radius: var(--radius-md);
    border: 1px solid var(--border);
  }
  .portal-tab-btn {
    border: none; background: transparent; padding: 8px 10px; border-radius: var(--radius-sm);
    font-size: 0.84rem; font-weight: 500; color: var(--text-secondary); cursor: pointer;
    transition: all var(--transition);
  }
  .portal-tab-btn.active { background: var(--surface-elevated); color: var(--pine-deep); font-weight: 600; box-shadow: var(--shadow-xs); }
  .signup-choice-grid {
    display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px;
  }
  .signup-choice-btn {
    border: 1px solid var(--border); background: var(--surface-muted); border-radius: var(--radius-md);
    padding: 12px 14px; text-align: left; cursor: pointer; transition: all var(--transition);
    display: flex; flex-direction: column; gap: 3px;
  }
  .signup-choice-btn strong { font-size: 0.86rem; color: var(--text); }
  .signup-choice-btn span { font-size: 0.75rem; color: var(--text-secondary); }
  .school-select-list {
    display: flex; flex-direction: column; gap: 8px; max-height: 220px; overflow-y: auto; margin-top: 8px;
  }
  .school-select-card {
    border: 1px solid var(--border); background: var(--surface-elevated); border-radius: var(--radius-md);
    padding: 10px 12px; cursor: pointer; text-align: left; width: 100%;
    transition: all var(--transition); display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;
  }
  .topbar-school-pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px;
    border-radius: 999px; background: var(--surface-muted); border: 1px solid var(--border-strong);
    color: var(--pine-deep); font-size: 0.78rem; font-weight: 600; max-width: 240px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  /* Quick Action Dropdown */
  .quick-action-wrap { position: relative; display: inline-flex; }
  .quick-action-menu {
    position: absolute; right: 0; top: 40px; min-width: 210px;
    background: var(--surface-elevated); border: 1px solid var(--border-strong);
    border-radius: var(--radius-md); box-shadow: var(--shadow-lg);
    padding: 6px; z-index: 45; display: none; flex-direction: column; gap: 2px;
  }
  .quick-action-menu.open { display: flex; }
  .quick-action-item {
    width: 100%; text-align: left; background: transparent; border: none; border-radius: var(--radius-sm);
    padding: 8px 10px; font-size: 0.82rem; font-weight: 500; color: var(--text); cursor: pointer;
    display: flex; align-items: center; gap: 8px; transition: background var(--transition);
  }
  .quick-action-item:hover { background: var(--surface-muted); }

  /* Interactive Pricing Cards */
  .pricing-grid {
    display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 18px;
  }
  .pricing-card {
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    padding: 20px; display: flex; flex-direction: column; gap: 12px; position: relative;
    transition: border-color var(--transition), transform var(--transition), box-shadow var(--transition);
  }
  .pricing-card:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
  .pricing-card.popular { border: 2px solid var(--primary); background: var(--surface-elevated); }
  .pricing-card.inactive { opacity: 0.72; background: var(--surface-muted); }
  .popular-badge {
    display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 999px;
    background: var(--primary); color: var(--surface-elevated); font-size: 0.7rem; font-weight: 700;
    letter-spacing: 0.03em; text-transform: uppercase;
  }
  .pricing-price {
    font-size: 1.75rem; font-weight: 700; color: var(--text); letter-spacing: -0.025em;
    font-variant-numeric: tabular-nums; line-height: 1.15;
  }
  .feature-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .feature-list li {
    display: flex; align-items: center; gap: 8px; font-size: 0.8rem; color: var(--text-secondary);
  }
  .feature-check {
    width: 16px; height: 16px; border-radius: 999px; background: var(--success-bg); color: var(--success);
    display: inline-flex; align-items: center; justify-content: center; font-size: 0.68rem; font-weight: 700; flex-shrink: 0;
  }

  /* 7-Stage Car-Runner Road Progress Timeline */
  .road-timeline-wrap {
    background: var(--surface-elevated); border: 1px solid var(--border);
    border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 12px;
  }
  .road-track {
    position: relative; height: 10px; background: var(--surface-muted);
    border-radius: 999px; margin: 26px 12px 14px; border: 1px solid var(--border);
  }
  .road-fill {
    position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px;
    background: linear-gradient(90deg, var(--pine-deep) 0%, var(--primary) 100%);
    transition: width 420ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .road-car-runner {
    position: absolute; top: -24px; transform: translateX(-50%);
    transition: left 480ms cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none; z-index: 3;
  }
  .road-stops {
    display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px;
    margin-top: 8px; text-align: center;
  }
  .road-stop { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .road-stop-dot {
    width: 18px; height: 18px; border-radius: 999px; font-size: 0.65rem; font-weight: 700;
    display: inline-flex; align-items: center; justify-content: center;
    background: var(--surface-muted); color: var(--text-muted); border: 1px solid var(--border-strong);
  }
  .road-stop.done .road-stop-dot { background: var(--pine-deep); border-color: var(--pine-deep); color: var(--surface-elevated); }
  .road-stop.current .road-stop-dot { background: var(--primary); border-color: var(--primary); color: var(--surface-elevated); }
  .road-stop-lbl { font-size: 0.67rem; font-weight: 500; color: var(--text-muted); line-height: 1.2; }
  .road-stop.done .road-stop-lbl, .road-stop.current .road-stop-lbl { color: var(--text); font-weight: 600; }
  .pw-wrap { position: relative; display: flex; align-items: center; }
  .pw-wrap .text-input { width: 100%; padding-right: 40px; }
  .pw-eye-btn {
    position: absolute; right: 6px; background: transparent; border: none;
    color: var(--text-secondary); cursor: pointer; padding: 4px 6px; font-size: 0.85rem;
  }
  .pw-eye-btn:hover { color: var(--text); }

  /* Learner AI Driving Coach Panel */
  .ai-chat-panel {
    position: fixed; top: 66px; right: 20px; z-index: 76;
    width: 380px; max-width: calc(100vw - 24px); height: 500px; max-height: calc(100vh - 84px);
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg); display: none; flex-direction: column; overflow: hidden;
  }
  .ai-chat-panel.open { display: flex; }
  .ai-chat-head {
    padding: 12px 16px; background: var(--nav-bg); color: #E6ECEE; border-bottom: 1px solid var(--nav-border);
    display: flex; align-items: center; justify-content: space-between;
  }
  .ai-chat-body {
    flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px;
    background: var(--bg);
  }
  .ai-msg {
    max-width: 86%; padding: 9px 12px; border-radius: 10px; font-size: 0.82rem; line-height: 1.48;
    white-space: pre-wrap;
  }
  .ai-msg.user { align-self: flex-end; background: var(--primary); color: var(--surface-elevated); }
  .ai-msg.assistant { align-self: flex-start; background: var(--surface); border: 1px solid var(--border); color: var(--text); }
  .ai-chips { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 12px; border-top: 1px solid var(--border); background: var(--surface); }
  .ai-chip {
    font-size: 0.72rem; padding: 4px 9px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--bg); color: var(--text-secondary); cursor: pointer;
    transition: border-color var(--transition), color var(--transition);
  }
  .ai-chip:hover { border-color: var(--primary-bright); color: var(--primary); }
  .ai-chat-foot { display: flex; gap: 8px; padding: 10px 12px; border-top: 1px solid var(--border); background: var(--surface); }

  /* Responsive */
  @media (max-width: 1180px) {
    .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 860px) {
    .grid-2 { grid-template-columns: 1fr; }
    .stepper { grid-template-columns: repeat(4, minmax(0, 1fr)); row-gap: 12px; }
    .auth-screen { grid-template-columns: 1fr; }
    .auth-brand-panel { display: none; }
  }
  @media (max-width: 767px) {
    aside.sidebar {
      position: fixed; left: 0; top: 0; bottom: 0; transform: translateX(-100%); width: 258px;
    }
    aside.sidebar.mobile-open { transform: translateX(0); }
    header.topbar { padding: 0 14px; }
    .cmd-trigger { min-width: 130px; }
    .kbd { display: none; }
    .content { padding: 16px; }
    .grid-4, .grid-3, .form-grid { grid-template-columns: 1fr; }
  }

  /* Pickup & Drop Tracking */
  .trk-search-wrap { position: relative; }
  .trk-suggest-list {
    position: absolute; top: 100%; left: 0; right: 0; z-index: 45;
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-sm);
    box-shadow: var(--shadow-md); max-height: 220px; overflow-y: auto; margin-top: 4px;
  }
  .trk-suggest-item {
    padding: 8px 10px; font-size: 0.8rem; cursor: pointer; border-bottom: 1px solid var(--border);
  }
  .trk-suggest-item:last-child { border-bottom: none; }
  .trk-suggest-item:hover { background: var(--surface-subtle); }
  .gps-map-frame.expanded {
    position: fixed; inset: 16px; z-index: 70; border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg); background: var(--surface);
  }
  .gps-map-frame.expanded #leaflet-map { height: calc(100vh - 32px) !important; }
`;
//# sourceMappingURL=styles.js.map