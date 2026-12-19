import { DRIVEFLOW_STYLES } from './ui/styles.js';
import { CLIENT_FORMATTERS_AND_DATA } from './ui/formatters.js';
import { CLIENT_STORE_SCRIPT } from './ui/store.js';
import { ADMIN_VIEWS_SCRIPT } from './ui/views-admin.js';
import { PORTAL_VIEWS_SCRIPT } from './ui/views-portals.js';
import { INTERACTIONS_SCRIPT } from './ui/interactions.js';
export function renderDriveFlowHtml() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DriveFlow — Driving School Management Platform</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
  <style>${DRIVEFLOW_STYLES}</style>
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
        <span class="portal-tag" id="portal-tag">ADMIN / OWNER PORTAL</span>
        <strong>Apex Driving Academy</strong>
        <span>HQ Branch • Asia/Kolkata (IST)</span>
      </div>
    </div>
    <nav class="nav-scroll" id="sidebar-nav"></nav>
    <div class="school-pill" id="demo-reset-wrap" style="margin-top:auto;">
      <div class="school-pill-body" style="display:flex;justify-content:space-between;align-items:center;">
        <span>Demo Workspace</span>
        <button class="btn btn-sm" style="height:24px;font-size:0.7rem;background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.14);color:#e2e8f0;" onclick="resetDemoData()">Reset</button>
      </div>
    </div>
  </aside>

  <!-- Secure 4-Portal Login Screen -->
  <div class="auth-screen" id="auth-screen" role="dialog" aria-modal="true" aria-label="DriveFlow Portal Login">
    <div class="auth-card">
      <div class="brand" style="color:var(--text);padding:0;">
        <span class="brand-mark">DF</span>
        <span>DriveFlow</span>
      </div>
      <div class="sub" style="margin-top:4px;">Sign in to your Apex Driving Academy portal</div>
      <div class="portal-tabs">
        <button type="button" class="portal-tab-btn active" data-portal="admin" onclick="selectAuthPortal('admin')">Admin</button>
        <button type="button" class="portal-tab-btn" data-portal="office" onclick="selectAuthPortal('office')">Office</button>
        <button type="button" class="portal-tab-btn" data-portal="instructor" onclick="selectAuthPortal('instructor')">Instructor</button>
        <button type="button" class="portal-tab-btn" data-portal="learner" onclick="selectAuthPortal('learner')">Learner</button>
      </div>
      <form onsubmit="submitLogin(event)">
        <div class="form-group">
          <label for="auth-username">Username *</label>
          <input class="text-input" id="auth-username" required autocomplete="username" placeholder="Enter username" />
        </div>
        <div class="form-group">
          <label for="auth-password">Password *</label>
          <input class="text-input" id="auth-password" type="password" required autocomplete="current-password" placeholder="Enter password" />
        </div>
        <div id="auth-error" class="form-error" style="margin-bottom:8px;"></div>
        <button type="submit" class="btn primary" style="width:100%;">Sign In to Portal</button>
      </form>
    </div>
  </div>

  <main class="workspace">
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn" id="nav-toggle" aria-label="Toggle navigation" onclick="handleNavToggle()">☰</button>
        <div class="breadcrumbs" id="breadcrumbs"><span>DriveFlow</span> / <strong>Executive Overview</strong></div>
      </div>
      <div class="topbar-right">
        <button type="button" class="cmd-trigger" onclick="openCommandPalette()" aria-label="Open global command palette">
          <span>🔍 Search learners, vehicles, invoices...</span>
          <span class="kbd">⌘K</span>
        </button>

        <button type="button" class="btn btn-sm danger" id="sos-topbar-btn" style="display:none;" onclick="openSosModal()">🛡️ SOS Emergency</button>

        <div class="role-pill-wrap">
          <span class="role-avatar" id="role-avatar">AD</span>
          <span style="font-size:0.8rem;font-weight:600;color:var(--text);" id="topbar-role-label">Admin / Owner</span>
          <span class="sub" id="topbar-user-label" style="font-size:0.75rem;padding-left:4px;border-left:1px solid var(--border);"></span>
        </div>

        <button class="btn btn-sm" onclick="logoutUser()" title="Sign out">Logout</button>

        <div class="notif-wrap">
          <button class="btn" onclick="toggleNotifPopover()" aria-label="Notifications">
            🔔 <span class="badge" id="unread-badge">0</span>
          </button>
          <div class="notif-popover" id="notif-popover" role="region" aria-label="Unread notifications">
            <div class="notif-pop-head">
              <span>Notifications</span>
              <button class="btn btn-sm ghost" onclick="markAllNotifsRead()">Mark all read</button>
            </div>
            <div class="notif-pop-list" id="notif-pop-list"></div>
            <div class="notif-pop-foot">
              <span class="sub">Asia/Kolkata (IST)</span>
              <button class="btn btn-sm" onclick="navigate('notifications')">View all →</button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <div class="content" id="main-content">
      <div class="empty-state">Loading DriveFlow workspace...</div>
    </div>
  </main>

  <!-- Command Palette Modal -->
  <div class="modal-backdrop" id="cmd-modal" role="dialog" aria-modal="true" aria-label="Command Palette" onclick="if(event.target===this)closeModal('cmd-modal')">
    <div class="modal">
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;">
        <input class="text-input" id="cmd-input" style="flex:1;" placeholder="Type learner name, vehicle reg, invoice #, or enquiry..." oninput="updateCommandResults(this.value)" />
        <button class="btn btn-sm" onclick="closeModal('cmd-modal')">ESC</button>
      </div>
      <div id="cmd-results" style="display:flex;flex-direction:column;gap:4px;"></div>
    </div>
  </div>

  <!-- Slide-Over Detail Drawer -->
  <div class="slide-drawer-backdrop" id="slide-drawer-backdrop" onclick="if(event.target===this)closeDrawer()">
    <div class="slide-drawer" role="dialog" aria-modal="true">
      <div class="slide-drawer-head">
        <div>
          <h2 id="drawer-title" style="margin:0 0 2px;font-size:1.1rem;">Detail</h2>
          <div class="sub" id="drawer-sub"></div>
        </div>
        <button class="btn btn-sm" onclick="closeDrawer()" aria-label="Close detail drawer">✕</button>
      </div>
      <div class="slide-drawer-body" id="drawer-body"></div>
    </div>
  </div>

  <!-- Dynamic Modal Host -->
  <div class="modal-backdrop" id="dynamic-modal" role="dialog" aria-modal="true" aria-labelledby="dynamic-modal-title" onclick="if(event.target===this)closeDynamicModal()">
    <div class="modal" id="dynamic-modal-box">
      <div class="modal-head">
        <h2 id="dynamic-modal-title">Modal</h2>
        <button class="btn btn-sm" onclick="closeDynamicModal()" aria-label="Close modal">✕</button>
      </div>
      <div id="dynamic-modal-body"></div>
    </div>
  </div>

  <div class="toast-stack" id="toast-stack" aria-live="polite"></div>

  <!-- Learner AI Driving Coach Floating Widget -->
  <button type="button" class="ai-fab" id="ai-coach-fab" style="display:none;" onclick="toggleAiCoach()">🤖 AI Driving Coach</button>
  <div class="ai-chat-panel" id="ai-chat-panel" role="dialog" aria-label="AI Driving Coach">
    <div class="ai-chat-head">
      <div><strong>DriveFlow AI Driving Coach</strong><div style="font-size:0.72rem;opacity:0.8;">Indian RTO & Practical Driving Mentor</div></div>
      <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,0.12);border-color:transparent;color:#fff;" onclick="toggleAiCoach()">✕</button>
    </div>
    <div class="ai-chat-body" id="ai-chat-body"></div>
    <div class="ai-chips">
      <button type="button" class="ai-chip" onclick="sendAiCoachPrompt('How do I master hill start?')">How do I master hill start?</button>
      <button type="button" class="ai-chip" onclick="sendAiCoachPrompt('Explain right-of-way at roundabouts')">Roundabout right-of-way</button>
      <button type="button" class="ai-chip" onclick="sendAiCoachPrompt('Tips for the H-track / 8-track test')">H-track / 8-track tips</button>
    </div>
    <form class="ai-chat-foot" onsubmit="event.preventDefault();sendAiCoachPrompt()">
      <input class="text-input" id="ai-chat-input" style="flex:1;" placeholder="Ask about clutch, parking, LL/DL..." />
      <button type="submit" class="btn primary btn-sm">Send</button>
    </form>
  </div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
  <script>
    ${CLIENT_FORMATTERS_AND_DATA}
    ${CLIENT_STORE_SCRIPT}
    ${ADMIN_VIEWS_SCRIPT}
    ${PORTAL_VIEWS_SCRIPT}
    ${INTERACTIONS_SCRIPT}
  </script>
</body>
</html>`;
}
//# sourceMappingURL=app-shell.js.map