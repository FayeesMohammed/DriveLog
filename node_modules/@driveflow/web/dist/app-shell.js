import { DRIVEFLOW_STYLES } from './ui/styles.js';
import { renderCarLoaderHtml, CLIENT_CAR_LOADER_SCRIPT } from './ui/car-loader.js';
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
  <title>DriveLog — Driving School Management Platform</title>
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
      <span class="brand-mark">DL</span>
      <span class="brand-text">DriveLog</span>
    </div>
    <div class="school-pill">
      <div class="school-pill-body">
        <span class="portal-tag" id="portal-tag">ADMIN / OWNER PORTAL</span>
        <strong id="sidebar-school-name">DriveLog</strong>
        <select id="super-school-switcher" class="select-input" style="display:none;width:100%;height:28px;font-size:0.75rem;margin:6px 0 4px;background:rgba(228,240,232,0.1);color:#E4F0E8;border-color:rgba(228,240,232,0.22);" onchange="switchSuperAdminSchool(this.value)" aria-label="Switch Driving School"></select>
        <span>HQ Branch • Asia/Kolkata (IST)</span>
      </div>
    </div>
    <nav class="nav-scroll" id="sidebar-nav"></nav>
    <div class="sidebar-user-card">
      <span class="sidebar-user-avatar" id="sidebar-user-avatar">DL</span>
      <div class="sidebar-user-meta">
        <div class="sidebar-user-name" id="sidebar-user-name">Signed Out</div>
        <div class="sidebar-user-role" id="sidebar-user-role">Portal</div>
      </div>
      <button type="button" class="btn btn-sm" style="height:26px;padding:0 8px;font-size:0.72rem;background:rgba(228,240,232,0.08);border-color:var(--nav-border);color:#E4F0E8;" onclick="logoutUser()" title="Sign out">Sign Out</button>
    </div>
    <div class="school-pill" id="demo-reset-wrap">
      <div class="school-pill-body" style="display:flex;justify-content:space-between;align-items:center;">
        <span>Workspace Data</span>
        <button class="btn btn-sm" style="height:24px;font-size:0.7rem;background:rgba(255,255,255,0.06);border-color:rgba(255,255,255,0.12);color:#E4E7EC;" onclick="resetDemoData()">Reset</button>
      </div>
    </div>
  </aside>

  <!-- Unified Homepage + Frosted Log In / Sign Up Screen over First-Person POV Sunrise Road -->
  <div class="auth-screen" id="auth-screen" role="dialog" aria-modal="true" aria-label="DriveLog Platform">
    <canvas id="auth-pov-canvas" aria-hidden="true"></canvas>

    <!-- Public DriveLog Homepage -->
    <div class="home-shell" id="auth-home-view">
      <nav class="home-nav" aria-label="Homepage Navigation">
        <div class="auth-wordmark">
          <span class="brand-mark" style="background:var(--pine-deep);color:var(--surface-elevated);border-color:var(--pine-border);">DL</span>
          <span>DriveLog</span>
        </div>
        <div class="toolbar">
          <button type="button" class="btn" onclick="openAuthFromHome('login')">Log In</button>
          <button type="button" class="btn primary" onclick="openAuthFromHome('signup')">Sign Up</button>
        </div>
      </nav>

      <section class="home-hero">
        <span class="pill" style="background:var(--surface-muted);color:var(--pine-deep);border:1px solid var(--border-strong);">Multi-School Driving Academy SaaS</span>
        <h1>Modern Driving School Operations, Reimagined.</h1>
        <p>Manage learner admissions, dual-control fleets, GST invoicing, live GPS pickup tracking, and 7-stage RTO licence lifecycles from one calm, multi-tenant workspace.</p>
        <div class="toolbar" style="justify-content:center;margin-top:6px;">
          <button type="button" class="btn primary" style="height:42px;padding:0 22px;" onclick="openAuthFromHome('login')">Sign In to Your School</button>
          <button type="button" class="btn" style="height:42px;padding:0 22px;" onclick="openAuthFromHome('signup')">Register as Learner / Driving School</button>
        </div>
      </section>

      <section class="home-pillars">
        <div class="home-pillar-card">
          <h3>🏫 Driving Schools &amp; Office</h3>
          <p>Enquiries, trial bookings, instructor payroll, GST invoices, UPI QR verification, fleet cost/km, and document approvals.</p>
        </div>
        <div class="home-pillar-card">
          <h3>🧑‍🏫 Instructors</h3>
          <p>Daily lesson schedules, skill assessments, live GPS pickup &amp; drop sharing, leave requests, and instant SOS safety alerts.</p>
        </div>
        <div class="home-pillar-card">
          <h3>🎓 Learners</h3>
          <p>Choose courses &amp; packages, self-book slots, track 7-stage licence progress, practice multilingual RTO mock tests, and get AI coaching.</p>
        </div>
      </section>
    </div>

    <div class="auth-hero-seamless" id="auth-hero-wordmark" style="display:none;">
      <div class="auth-wordmark">
        <span class="brand-mark" style="background:var(--pine-deep);color:var(--surface-elevated);border-color:var(--pine-border);">DL</span>
        <span>DriveLog</span>
      </div>
    </div>

    <div class="auth-card" id="auth-card" style="display:none;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <button type="button" class="btn btn-sm ghost" onclick="backToHomeView()">← Back to Home</button>
        <span class="sub">Asia/Kolkata (IST)</span>
      </div>
      <div class="auth-mode-tabs" id="auth-mode-tabs">
        <button type="button" class="portal-tab-btn active" data-mode="login" onclick="switchAuthMode('login')">Log In</button>
        <button type="button" class="portal-tab-btn" data-mode="signup" onclick="switchAuthMode('signup')">Sign Up</button>
      </div>

      <!-- MODE 1: Log In (School Name + Username + Password, Auto-Detect Role) -->
      <form id="auth-login-form" onsubmit="submitLogin(event)">
        <div class="form-group">
          <label for="auth-school">Driving School Name <span class="sub">(optional for Main Admin)</span></label>
          <input class="text-input" id="auth-school" list="auth-school-datalist" autocomplete="organization" placeholder="Enter your driving school name" />
          <datalist id="auth-school-datalist"></datalist>
        </div>
        <div class="form-group">
          <label for="auth-username">Username *</label>
          <input class="text-input" id="auth-username" required autocomplete="username" placeholder="Enter username" />
        </div>
        <div class="form-group">
          <label for="auth-password">Password *</label>
          <div class="pw-wrap">
            <input class="text-input" id="auth-password" type="password" required autocomplete="current-password" placeholder="Enter password" />
            <button type="button" class="pw-eye-btn" id="auth-pw-eye" onclick="togglePasswordVisibility('auth-password', 'auth-pw-eye')" aria-label="Show or hide password">👁</button>
          </div>
        </div>
        <div id="auth-error" class="form-error" style="margin-bottom:10px;"></div>
        <button type="submit" class="btn primary" style="width:100%;height:40px;">Sign In</button>
      </form>

      <!-- MODE 2: Sign Up Choice (Learner OR New Driving School) -->
      <div id="signup-choice-wrap" style="display:none;">
        <div class="signup-choice-grid">
          <button type="button" class="signup-choice-btn active" data-signup-type="learner" onclick="switchSignupType('learner')">
            <strong>I am a Learner</strong>
            <span>Enroll &amp; select a nearby driving school</span>
          </button>
          <button type="button" class="signup-choice-btn" data-signup-type="school" onclick="switchSignupType('school')">
            <strong>Register a New Driving School</strong>
            <span>Onboard your school &amp; admin portal</span>
          </button>
        </div>
        <div class="sub" style="margin-bottom:14px;">Instructors are added by their driving school.</div>
      </div>

      <!-- Path 2A: Learner Sign Up -->
      <form id="auth-signup-form" style="display:none;" onsubmit="submitLearnerSignup(event)">
        <div style="background:var(--surface-muted);border:1px solid var(--border);border-radius:var(--radius-md);padding:12px;margin-bottom:14px;">
          <div style="font-size:0.84rem;font-weight:600;color:var(--text);margin-bottom:8px;">1. Select Your Driving School *</div>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom:6px;">
              <label for="su-state">State / UT *</label>
              <select class="select-input" id="su-state" required onchange="loadNearbySchoolsForSignup()"></select>
            </div>
            <div class="form-group" style="margin-bottom:6px;">
              <label for="su-area">City / Area / Pincode</label>
              <input class="text-input" id="su-area" placeholder="e.g. Indiranagar or 560038" oninput="loadNearbySchoolsForSignup()" />
            </div>
          </div>
          <input type="hidden" id="su-school-id" />
          <div id="su-school-hint" class="sub" style="margin-top:4px;"></div>
          <div id="su-school-list" class="school-select-list"></div>
        </div>

        <div class="form-group">
          <label for="su-name">Full Name *</label>
          <input class="text-input" id="su-name" required placeholder="e.g. Aarav Menon" />
        </div>
        <div class="form-group">
          <label for="su-address">Address *</label>
          <textarea class="textarea-input" id="su-address" required rows="2" placeholder="House/Flat No, Street, City, PIN"></textarea>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label for="su-phone">Phone Number (10-digit) *</label>
            <input class="text-input tabular" id="su-phone" required placeholder="9876543210" />
          </div>
          <div class="form-group">
            <label for="su-email">Gmail / Email Address *</label>
            <input class="text-input" id="su-email" type="email" required placeholder="name@gmail.com" />
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label for="su-user">Username *</label>
            <input class="text-input" id="su-user" required minlength="3" placeholder="Choose username" />
          </div>
          <div class="form-group">
            <label for="su-pass">Password *</label>
            <div class="pw-wrap">
              <input class="text-input" id="su-pass" type="password" required minlength="3" placeholder="Create password" />
              <button type="button" class="pw-eye-btn" id="su-pw-eye" onclick="togglePasswordVisibility('su-pass', 'su-pw-eye')" aria-label="Show or hide password">👁</button>
            </div>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label for="su-vehicle">Vehicle / Training Choice *</label>
            <select class="select-input" id="su-vehicle" required>
              <option value="SCOOTER_ONLY">Scooter / Two-Wheeler Only</option>
              <option value="CAR_ONLY" selected>Car Only (LMV)</option>
              <option value="BOTH_CAR_SCOOTER">Both (Car + Scooter / Two-Wheeler)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="su-lic-status">Current Licence Status *</label>
            <select class="select-input" id="su-lic-status" required onchange="onSignupLicenceStatusChange()">
              <option value="NONE">No Learner's Licence (New Applicant)</option>
              <option value="HAS_LL">Already Have a Learner's Licence (LL)</option>
              <option value="EXPIRED_DL">Expired Licence (Renewal)</option>
            </select>
          </div>
        </div>
        <div id="su-ll-fields" style="display:none;">
          <div class="form-grid">
            <div class="form-group"><label for="su-ll-num">LL Number *</label><input class="text-input tabular" id="su-ll-num" placeholder="KA01-LL-2026-0001" /></div>
            <div class="form-group"><label for="su-ll-issue">LL Issue Date</label><input class="text-input" id="su-ll-issue" type="date" /></div>
          </div>
          <div class="form-group"><label for="su-ll-exp">LL Expiry Date</label><input class="text-input" id="su-ll-exp" type="date" /></div>
        </div>
        <div id="su-dl-fields" style="display:none;">
          <div class="form-grid">
            <div class="form-group"><label for="su-dl-num">Expired DL Number *</label><input class="text-input tabular" id="su-dl-num" placeholder="KA01-DL-2016-0001" /></div>
            <div class="form-group"><label for="su-dl-exp">DL Expiry Date</label><input class="text-input" id="su-dl-exp" type="date" /></div>
          </div>
        </div>
        <div id="su-error" class="form-error" style="margin-bottom:10px;"></div>
        <button type="submit" class="btn primary" style="width:100%;height:40px;">Create Learner Account</button>
      </form>

      <!-- Path 2B: Register a New Driving School -->
      <form id="auth-school-signup-form" style="display:none;" onsubmit="submitSchoolSignup(event)">
        <div style="font-size:0.84rem;font-weight:600;color:var(--text);margin-bottom:8px;">1. Driving School Details</div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-name">Driving School Name *</label><input class="text-input" id="sc-name" required placeholder="e.g. Horizon Motor Driving School" /></div>
          <div class="form-group"><label for="sc-owner">Owner Full Name *</label><input class="text-input" id="sc-owner" required placeholder="Owner full name" /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-phone">Official Phone *</label><input class="text-input tabular" id="sc-phone" required placeholder="9876543210" /></div>
          <div class="form-group"><label for="sc-email">Official Email / Gmail *</label><input class="text-input" id="sc-email" type="email" required placeholder="school@gmail.com" /></div>
        </div>
        <div class="form-group"><label for="sc-address">Full Street Address *</label><textarea class="textarea-input" id="sc-address" required rows="2" placeholder="Building, Street, Landmark"></textarea></div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-area">City / Area / Locality *</label><input class="text-input" id="sc-area" required placeholder="e.g. Koramangala" /></div>
          <div class="form-group"><label for="sc-district">District *</label><input class="text-input" id="sc-district" required placeholder="e.g. Bengaluru Urban" /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-state">State / UT *</label><select class="select-input" id="sc-state" required></select></div>
          <div class="form-group"><label for="sc-pincode">Pincode *</label><input class="text-input tabular" id="sc-pincode" required placeholder="560034" /></div>
        </div>

        <div style="font-size:0.84rem;font-weight:600;color:var(--text);margin:12px 0 8px;">2. Credibility &amp; Verification Documents</div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-rto-no">RTO Driving School Licence / Form 11 No. *</label><input class="text-input tabular" id="sc-rto-no" required placeholder="e.g. KA-01-MDS-2026-102" /></div>
          <div class="form-group"><label for="sc-gstin">GSTIN / Business Reg. (Optional)</label><input class="text-input tabular" id="sc-gstin" placeholder="29ABCDE1234F1Z5" /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-doc-rto">RTO Licence / Form 11 Copy *</label><input class="text-input" id="sc-doc-rto" type="file" required accept=".pdf,.jpg,.jpeg,.png,image/*" /></div>
          <div class="form-group"><label for="sc-doc-owner-id">Owner ID Proof (Aadhaar/PAN) *</label><input class="text-input" id="sc-doc-owner-id" type="file" required accept=".pdf,.jpg,.jpeg,.png,image/*" /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-doc-address">School Address / Trade Proof *</label><input class="text-input" id="sc-doc-address" type="file" required accept=".pdf,.jpg,.jpeg,.png,image/*" /></div>
          <div class="form-group"><label for="sc-doc-gst">GST / Registration Copy (Optional)</label><input class="text-input" id="sc-doc-gst" type="file" accept=".pdf,.jpg,.jpeg,.png,image/*" /></div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-doc-rc">Dual-Control Fleet RC Sample (Optional)</label><input class="text-input" id="sc-doc-rc" type="file" accept=".pdf,.jpg,.jpeg,.png,image/*" /></div>
          <div class="form-group"><label for="sc-doc-logo">School Logo (Optional)</label><input class="text-input" id="sc-doc-logo" type="file" accept=".jpg,.jpeg,.png,image/*" /></div>
        </div>

        <div style="font-size:0.84rem;font-weight:600;color:var(--text);margin:12px 0 8px;">3. Admin &amp; Office Login Credentials</div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-admin-user">Admin Username *</label><input class="text-input" id="sc-admin-user" required minlength="3" placeholder="e.g. horizon_admin" /></div>
          <div class="form-group">
            <label for="sc-admin-pass">Admin Password *</label>
            <div class="pw-wrap">
              <input class="text-input" id="sc-admin-pass" type="password" required minlength="3" placeholder="Create admin password" />
              <button type="button" class="pw-eye-btn" id="sc-admin-eye" onclick="togglePasswordVisibility('sc-admin-pass', 'sc-admin-eye')" aria-label="Show or hide password">👁</button>
            </div>
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group"><label for="sc-office-user">Office Username (Optional)</label><input class="text-input" id="sc-office-user" placeholder="e.g. horizon_office" /></div>
          <div class="form-group">
            <label for="sc-office-pass">Office Password (Optional)</label>
            <div class="pw-wrap">
              <input class="text-input" id="sc-office-pass" type="password" placeholder="Optional office password" />
              <button type="button" class="pw-eye-btn" id="sc-office-eye" onclick="togglePasswordVisibility('sc-office-pass', 'sc-office-eye')" aria-label="Show or hide password">👁</button>
            </div>
          </div>
        </div>
        <div id="sc-error" class="form-error" style="margin-bottom:10px;"></div>
        <button type="submit" class="btn primary" style="width:100%;height:40px;">Register Driving School &amp; Open Admin Portal</button>
      </form>

      <!-- Post-Signup Document Upload Step -->
      <div id="auth-docs-step" style="display:none;"></div>
    </div>
  </div>

  <main class="workspace">
    <header class="topbar">
      <div class="topbar-left">
        <button class="btn" id="nav-toggle" aria-label="Toggle navigation" onclick="handleNavToggle()">☰</button>
        <div class="breadcrumbs" id="breadcrumbs"><span>DriveLog</span> / <strong>Executive Overview</strong></div>
      </div>
      <div class="topbar-right">
        <button type="button" class="cmd-trigger" onclick="openCommandPalette()" aria-label="Open global command palette">
          <span>🔍 Search learners, vehicles, invoices...</span>
          <span class="kbd">⌘K</span>
        </button>

        <button type="button" class="btn btn-sm primary" id="ai-coach-fab" style="display:none;" onclick="toggleAiCoach()">🤖 AI Coach</button>
        <button type="button" class="btn btn-sm danger" id="sos-topbar-btn" style="display:none;" onclick="openSosModal()">🛡️ SOS</button>

        <span class="topbar-school-pill" id="topbar-school-name" title="Active Driving School">DriveLog</span>

        <div class="notif-wrap">
          <button class="btn" onclick="toggleNotifPopover()" aria-label="Notifications">
            🔔 <span class="badge" id="unread-badge">0</span>
          </button>
          <div class="notif-popover" id="notif-popover" role="region" aria-label="Unread notifications">
            <div class="notif-pop-head">
              <span>Notifications</span>
              <button class="btn btn-sm ghost" id="notif-pop-mark-all" onclick="markAllNotifsRead()">Mark all read</button>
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
      <div class="empty-state">${renderCarLoaderHtml({ size: 'lg', surface: 'alabaster', label: 'Loading DriveLog workspace…' })}</div>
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

  <!-- Learner AI Driving Coach Panel -->
  <div class="ai-chat-panel" id="ai-chat-panel" role="dialog" aria-label="AI Driving Coach">
    <div class="ai-chat-head">
      <div><strong>DriveLog AI Driving Coach</strong><div style="font-size:0.72rem;opacity:0.8;">Indian RTO & Practical Driving Mentor</div></div>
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
    ${CLIENT_CAR_LOADER_SCRIPT}
    ${CLIENT_STORE_SCRIPT}
    ${ADMIN_VIEWS_SCRIPT}
    ${PORTAL_VIEWS_SCRIPT}
    ${INTERACTIONS_SCRIPT}
  </script>
</body>
</html>`;
}
//# sourceMappingURL=app-shell.js.map