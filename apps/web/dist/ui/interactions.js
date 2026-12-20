export const INTERACTIONS_SCRIPT = `
  const NAV_CONFIG = {
    ADMIN: [
      { group: 'Overview', items: [{ id: 'dashboard', label: 'Executive Overview', icon: '📊' }] },
      { group: 'School Operations', items: [
        { id: 'enquiries', label: 'Enquiries & Trials', icon: '📋' },
        { id: 'students', label: 'Learners', icon: '🎓' },
        { id: 'instructors', label: 'Instructors', icon: '🧑‍🏫' },
        { id: 'courses', label: 'Courses & Pricing', icon: '📘' },
      ]},
      { group: 'Resources', items: [
        { id: 'scheduling', label: 'Scheduling & Calendar', icon: '📅' },
        { id: 'tracking', label: 'Pickup & Drop Tracking', icon: '📍' },
        { id: 'fleet', label: 'Fleet & Vehicles', icon: '🚗' },
      ]},
      { group: 'Licensing & Tests', items: [
        { id: 'licence', label: 'Licence & Official Tests', icon: '🪪' },
      ]},
      { group: 'Finance & Payroll', items: [
        { id: 'finance', label: 'Invoices, UPI QR & Expenses', icon: '🧾' },
        { id: 'payroll', label: 'Instructor Payroll', icon: '💳' },
      ]},
      { group: 'Inbox', items: [
        { id: 'notifications', label: 'Notifications', icon: '🔔', badge: true },
      ]},
    ],
    INSTRUCTOR: [
      { group: 'Instructor Workspace', items: [
        { id: 'dashboard', label: 'My Today & Overview', icon: '📊' },
        { id: 'scheduling', label: 'My Lesson Schedule', icon: '📅' },
        { id: 'tracking', label: 'Pickup & Drop Tracking', icon: '📍' },
        { id: 'students', label: 'My Assigned Learners', icon: '🎓' },
        { id: 'fleet', label: 'Assigned Vehicles', icon: '🚗' },
        { id: 'payroll', label: 'My Payslips', icon: '💳' },
        { id: 'notifications', label: 'Notifications', icon: '🔔', badge: true },
        { id: 'security', label: 'Account & Security', icon: '🔐' },
      ]},
    ],
    OFFICE: [
      { group: 'Office Operations', items: [
        { id: 'dashboard', label: 'Office Operations Desk', icon: '🗂️' },
        { id: 'enquiries', label: 'Enquiries & Trials', icon: '📋' },
        { id: 'students', label: 'Learners', icon: '🎓' },
        { id: 'instructors', label: 'Instructors', icon: '🧑‍🏫' },
      ]},
      { group: 'Scheduling & Fleet', items: [
        { id: 'scheduling', label: 'Scheduling & Calendar', icon: '📅' },
        { id: 'tracking', label: 'Pickup & Drop Tracking', icon: '📍' },
        { id: 'fleet', label: 'Fleet & Vehicles', icon: '🚗' },
        { id: 'licence', label: 'Licence & Official Tests', icon: '🪪' },
      ]},
      { group: 'Front-Desk Finance', items: [
        { id: 'finance', label: 'Fee Collection & Proofs', icon: '🧾' },
        { id: 'notifications', label: 'Notifications', icon: '🔔', badge: true },
      ]},
    ],
    LEARNER: [
      { group: 'LEARNER PORTAL', items: [
        { id: 'dashboard', label: 'My Learning Hub', icon: '📊' },
        { id: 'scheduling', label: 'My Bookings & Self-Book', icon: '📅' },
        { id: 'tracking', label: 'Pickup & Drop Tracking', icon: '📍' },
        { id: 'courses', label: 'My Course & Fee Log', icon: '📘' },
        { id: 'mocktest', label: 'LL Study & RTO Mock Test', icon: '📝' },
        { id: 'testguide', label: 'Test Guide & Do\\'s / Don\\'ts', icon: '📋' },
        { id: 'documents', label: 'Documents & Profile', icon: '🪪' },
        { id: 'finance', label: 'My Fees, Payments & Receipts', icon: '🧾' },
        { id: 'notifications', label: 'Notifications', icon: '🔔', badge: true },
        { id: 'security', label: 'Account & Security', icon: '🔐' },
      ]},
    ],
  };

  function toast(msg, type) {
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    document.getElementById('toast-stack').appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  function openModal(id) {
    document.getElementById(id).classList.add('open');
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  }
  function closeDynamicModal() {
    if (typeof closeDtpPopover === 'function') closeDtpPopover();
    closeModal('dynamic-modal');
  }
  function showDynamicModal(title, bodyHtml, large) {
    const modal = document.getElementById('dynamic-modal-box');
    modal.className = 'modal' + (large ? ' modal-lg' : '');
    document.getElementById('dynamic-modal-title').textContent = title;
    document.getElementById('dynamic-modal-body').innerHTML = bodyHtml;
    openModal('dynamic-modal');
    if (typeof enhanceDateTimePickers === 'function') enhanceDateTimePickers(modal);
  }

  function toggleMobileNav(open) {
    document.getElementById('sidebar').classList.toggle('mobile-open', open);
    document.getElementById('drawer-backdrop').classList.toggle('open', open);
  }
  function handleNavToggle() {
    if (window.innerWidth < 768) {
      toggleMobileNav(!document.getElementById('sidebar').classList.contains('mobile-open'));
    } else {
      document.getElementById('sidebar').classList.toggle('collapsed');
    }
  }

  function renderSidebar() {
    const groups = NAV_CONFIG[appState.role] || NAV_CONFIG.ADMIN;
    const unread = getUnreadCountForRole(appState.role);
    const portalTag = appState.role === 'ADMIN'
      ? 'ADMIN / OWNER PORTAL'
      : appState.role === 'OFFICE'
      ? 'OFFICE PORTAL'
      : appState.role === 'INSTRUCTOR'
      ? 'INSTRUCTOR WORKSPACE'
      : 'LEARNER PORTAL';
    const tagEl = document.getElementById('portal-tag');
    if (tagEl) tagEl.textContent = portalTag;

    const resetWrap = document.getElementById('demo-reset-wrap');
    if (resetWrap) resetWrap.style.display = appState.role === 'ADMIN' ? 'block' : 'none';

    const html = groups.map((g) =>
      '<div class="nav-group-title">' + esc(g.group) + '</div>' +
      g.items.map((it) =>
        '<button class="nav-btn ' + (appState.page === it.id ? 'active' : '') + '" onclick="navigate(\\'' + it.id + '\\')">' +
          '<span class="nav-icon">' + it.icon + '</span>' +
          '<span class="nav-label">' + esc(it.label) + '</span>' +
          (it.badge ? '<span class="nav-badge" id="nav-notif-badge" style="display:' + (unread > 0 ? 'inline-block' : 'none') + '">' + unread + '</span>' : '') +
        '</button>'
      ).join('')
    ).join('');
    document.getElementById('sidebar-nav').innerHTML = html;
  }

  function cleanupLeafletMap() {
    if (leafletMapInstance) {
      try { leafletMapInstance.remove(); } catch {}
      leafletMapInstance = null;
      leafletVehicleMarker = null;
      leafletPickupMarker = null;
      leafletDropMarker = null;
      leafletRouteLine = null;
    }
    if (gpsPollTimer) {
      clearInterval(gpsPollTimer);
      gpsPollTimer = null;
    }
  }

  function toggleQuickActionMenu(ev) {
    if (ev) ev.stopPropagation();
    const menu = document.getElementById('quick-action-menu');
    if (menu) menu.classList.toggle('open');
  }
  function closeQuickActionMenu() {
    const menu = document.getElementById('quick-action-menu');
    if (menu) menu.classList.remove('open');
  }
  document.addEventListener('click', (e) => {
    const wrap = e.target && e.target.closest ? e.target.closest('.quick-action-wrap') : null;
    if (!wrap) closeQuickActionMenu();
  });

  function navigate(page) {
    if (appState.page === 'tracking' && page !== 'tracking') cleanupLeafletMap();
    appState.page = page;
    appState.searchQuery = '';
    toggleMobileNav(false);
    document.getElementById('notif-popover').classList.remove('open');
    saveState(true);
    renderAll();
  }

  function setPreset(preset) {
    appState.preset = preset;
    saveState(true);
    renderPage();
  }

  function renderPage() {
    const root = document.getElementById('main-content');
    const u = window.__authUser;
    const roleLabelEl = document.getElementById('topbar-role-label');
    const userLabelEl = document.getElementById('topbar-user-label');
    const avatar = document.getElementById('role-avatar');
    if (avatar) avatar.textContent = appState.role === 'ADMIN' ? 'AD' : appState.role === 'OFFICE' ? 'OF' : appState.role === 'INSTRUCTOR' ? 'IN' : 'LR';
    if (roleLabelEl) roleLabelEl.textContent = fmtEnum(appState.role);
    if (userLabelEl && u) userLabelEl.textContent = u.full_name + ' (@' + u.username + ')';

    const sbAv = document.getElementById('sidebar-user-avatar');
    const sbName = document.getElementById('sidebar-user-name');
    const sbRole = document.getElementById('sidebar-user-role');
    if (u) {
      const initials = (u.full_name || u.username || 'DF').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      if (sbAv) sbAv.textContent = initials;
      if (sbName) sbName.textContent = u.full_name;
      if (sbRole) sbRole.textContent = fmtEnum(appState.role) + ' • @' + u.username;
    }

    const aiFab = document.getElementById('ai-coach-fab');
    if (aiFab) aiFab.style.display = appState.role === 'LEARNER' ? 'inline-flex' : 'none';
    const sosBtn = document.getElementById('sos-topbar-btn');
    if (sosBtn) sosBtn.style.display = (appState.role === 'INSTRUCTOR' || appState.role === 'LEARNER') ? 'inline-flex' : 'none';
    if (appState.role !== 'LEARNER') {
      const panel = document.getElementById('ai-chat-panel');
      if (panel) panel.classList.remove('open');
    }

    const groups = NAV_CONFIG[appState.role] || NAV_CONFIG.ADMIN;
    let pageLabel = appState.page;
    groups.forEach((g) => g.items.forEach((it) => { if (it.id === appState.page) pageLabel = it.label; }));
    const roleName = fmtEnum(appState.role);
    document.getElementById('breadcrumbs').innerHTML = '<span>DriveLog</span> / <span>' + esc(roleName) + '</span> / <strong>' + esc(pageLabel) + '</strong>';

    if (appState.role === 'ADMIN') {
      if (appState.page === 'dashboard') root.innerHTML = renderAdminDashboard();
      else if (appState.page === 'enquiries') root.innerHTML = renderAdminEnquiries();
      else if (appState.page === 'students') root.innerHTML = renderAdminLearners();
      else if (appState.page === 'instructors') root.innerHTML = renderAdminInstructors();
      else if (appState.page === 'courses') root.innerHTML = renderAdminCourses();
      else if (appState.page === 'scheduling') root.innerHTML = renderAdminScheduling();
      else if (appState.page === 'tracking') root.innerHTML = renderGpsTrackingPage();
      else if (appState.page === 'fleet') root.innerHTML = renderAdminFleet();
      else if (appState.page === 'licence') root.innerHTML = renderAdminLicence();
      else if (appState.page === 'finance') root.innerHTML = renderAdminFinance();
      else if (appState.page === 'payroll') root.innerHTML = renderAdminPayroll();
      else if (appState.page === 'notifications') root.innerHTML = renderNotificationsPage();
      else root.innerHTML = renderAdminDashboard();
    } else if (appState.role === 'OFFICE') {
      if (appState.page === 'dashboard') root.innerHTML = renderOfficeDashboard();
      else if (appState.page === 'enquiries') root.innerHTML = renderAdminEnquiries();
      else if (appState.page === 'students') root.innerHTML = renderAdminLearners();
      else if (appState.page === 'instructors') root.innerHTML = renderAdminInstructors();
      else if (appState.page === 'scheduling') root.innerHTML = renderAdminScheduling();
      else if (appState.page === 'tracking') root.innerHTML = renderGpsTrackingPage();
      else if (appState.page === 'fleet') root.innerHTML = renderAdminFleet();
      else if (appState.page === 'licence') root.innerHTML = renderAdminLicence();
      else if (appState.page === 'finance') root.innerHTML = renderAdminFinance();
      else if (appState.page === 'notifications') root.innerHTML = renderNotificationsPage();
      else root.innerHTML = renderOfficeDashboard();
    } else if (appState.role === 'INSTRUCTOR') {
      if (appState.page === 'dashboard') root.innerHTML = renderInstructorDashboard();
      else if (appState.page === 'scheduling') root.innerHTML = renderInstructorSchedule();
      else if (appState.page === 'tracking') root.innerHTML = renderGpsTrackingPage();
      else if (appState.page === 'students') root.innerHTML = renderInstructorLearners();
      else if (appState.page === 'fleet') root.innerHTML = renderInstructorVehicles();
      else if (appState.page === 'payroll') root.innerHTML = renderInstructorPayslips();
      else if (appState.page === 'notifications') root.innerHTML = renderNotificationsPage();
      else if (appState.page === 'security') root.innerHTML = renderAccountSecurityPage();
      else root.innerHTML = renderInstructorDashboard();
    } else {
      if (appState.page === 'dashboard') root.innerHTML = renderLearnerDashboard();
      else if (appState.page === 'scheduling') root.innerHTML = renderLearnerBookings();
      else if (appState.page === 'tracking') root.innerHTML = renderGpsTrackingPage();
      else if (appState.page === 'courses') root.innerHTML = renderLearnerCourse();
      else if (appState.page === 'mocktest') root.innerHTML = renderLearnerMockHub();
      else if (appState.page === 'testguide') root.innerHTML = renderTestGuidePage();
      else if (appState.page === 'documents') root.innerHTML = renderLearnerDocumentsPage();
      else if (appState.page === 'finance') root.innerHTML = renderLearnerFinance();
      else if (appState.page === 'notifications') root.innerHTML = renderNotificationsPage();
      else if (appState.page === 'security') root.innerHTML = renderAccountSecurityPage();
      else root.innerHTML = renderLearnerDashboard();
    }
    syncHeaderBadge();
    if (appState.page === 'tracking') setTimeout(initLeafletMap, 40);
    else cleanupLeafletMap();
  }

  function renderAll() {
    renderSidebar();
    renderPage();
    if (appState.drawer) renderDrawer();
  }

  // ==================== NOTIFICATION POPOVER & SYNC ====================
  function renderNotifPopoverList() {
    const markBtn = document.getElementById('notif-pop-mark-all');
    const unreadCnt = getUnreadCountForRole(appState.role);
    if (markBtn) {
      markBtn.disabled = unreadCnt === 0;
      markBtn.title = unreadCnt === 0 ? 'No unread messages' : 'Mark all unread messages as read';
    }
    const listEl = document.getElementById('notif-pop-list');
    if (!listEl) return;
    const items = appState.notifications.filter((n) => n.role === appState.role).slice(0, 5);
    listEl.innerHTML = items.length ? items.map((n) =>
      '<div class="notif-pop-item ' + (n.readStatus === 'UNREAD' ? 'unread' : '') + '" onclick="markOneNotifRead(\\'' + n.id + '\\');navigate(\\'' + (n.targetPage || 'notifications') + '\\')">' +
        '<div style="display:flex;justify-content:space-between;gap:8px;"><strong>' + esc(n.title) + '</strong><span class="pill ' + (n.priority === 'URGENT' ? 'danger' : 'info') + '">' + fmtEnum(n.priority) + '</span></div>' +
        '<div class="sub">' + esc(n.body) + '</div>' +
        '<div class="sub tabular">' + fmtIST(n.createdAtUtc) + '</div>' +
      '</div>'
    ).join('') : '<div class="empty-state" style="padding:20px;">All caught up!</div>';
  }

  function toggleNotifPopover() {
    const pop = document.getElementById('notif-popover');
    const isOpen = pop.classList.contains('open');
    if (isOpen) {
      pop.classList.remove('open');
      return;
    }
    renderNotifPopoverList();
    pop.classList.add('open');
  }

  function markOneNotifRead(id) {
    const n = appState.notifications.find((x) => x.id === id);
    if (n) n.readStatus = 'READ';
    saveState();
    syncHeaderBadge();
    renderNotifPopoverList();
    renderPage();
  }

  function markAllNotifsRead() {
    if (getUnreadCountForRole(appState.role) === 0) return;
    appState.notifications.forEach((n) => {
      if (n.role === appState.role) n.readStatus = 'READ';
    });
    saveState();
    syncHeaderBadge();
    renderNotifPopoverList();
    toast('All notifications marked read', 'success');
    renderPage();
  }

  // ==================== COMMAND PALETTE (⌘K) ====================
  let cmdResults = [];
  let cmdSelIdx = 0;

  function openCommandPalette() {
    openModal('cmd-modal');
    const inp = document.getElementById('cmd-input');
    inp.value = '';
    updateCommandResults('');
    setTimeout(() => inp.focus(), 40);
  }

  function updateCommandResults(query) {
    const q = query.trim().toLowerCase();
    const list = [];
    appState.learners.forEach((l) => {
      if (!q || l.fullName.toLowerCase().includes(q) || l.phone.includes(q)) {
        list.push({ kind: 'Learner', title: l.fullName, sub: fmtEnum(l.licenceStage), action: () => { navigate('students'); openDrawer('LEARNER', l.id); } });
      }
    });
    appState.vehicles.forEach((v) => {
      if (!q || v.registrationNumber.toLowerCase().includes(q) || v.model.toLowerCase().includes(q)) {
        list.push({ kind: 'Vehicle', title: v.registrationNumber, sub: v.make + ' ' + v.model + ' • ' + fmtEnum(v.status), action: () => { navigate('fleet'); openDrawer('VEHICLE', v.id); } });
      }
    });
    appState.invoices.forEach((i) => {
      if (!q || i.invoiceNumber.toLowerCase().includes(q) || i.title.toLowerCase().includes(q)) {
        list.push({ kind: 'Invoice', title: i.invoiceNumber, sub: fmtINR(i.grandTotal) + ' • ' + fmtEnum(i.status), action: () => { navigate('finance'); } });
      }
    });
    appState.enquiries.forEach((e) => {
      if (!q || e.fullName.toLowerCase().includes(q) || e.phone.includes(q)) {
        list.push({ kind: 'Enquiry', title: e.fullName, sub: fmtEnum(e.status) + ' • ' + e.phone, action: () => { navigate('enquiries'); openDrawer('ENQUIRY', e.id); } });
      }
    });
    cmdResults = list.slice(0, 8);
    cmdSelIdx = 0;
    renderCommandResults();
  }

  function renderCommandResults() {
    const el = document.getElementById('cmd-results');
    el.innerHTML = cmdResults.length ? cmdResults.map((r, idx) =>
      '<div class="cmd-item ' + (idx === cmdSelIdx ? 'selected' : '') + '" onclick="runCommandIndex(' + idx + ')">' +
        '<div><strong>' + esc(r.title) + '</strong><div class="sub">' + esc(r.sub) + '</div></div>' +
        '<span class="pill info">' + esc(r.kind) + '</span>' +
      '</div>'
    ).join('') : '<div class="empty-state" style="padding:18px;">No matching records found.</div>';
  }

  function runCommandIndex(idx) {
    const item = cmdResults[idx];
    if (item) {
      closeModal('cmd-modal');
      item.action();
    }
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openCommandPalette();
      return;
    }
    if (e.key === 'Escape') {
      closeModal('cmd-modal');
      closeDynamicModal();
      closeDrawer();
      document.getElementById('notif-popover').classList.remove('open');
      toggleMobileNav(false);
    }
    const cmdOpen = document.getElementById('cmd-modal').classList.contains('open');
    if (cmdOpen && cmdResults.length) {
      if (e.key === 'ArrowDown') { e.preventDefault(); cmdSelIdx = (cmdSelIdx + 1) % cmdResults.length; renderCommandResults(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cmdSelIdx = (cmdSelIdx - 1 + cmdResults.length) % cmdResults.length; renderCommandResults(); }
      else if (e.key === 'Enter') { e.preventDefault(); runCommandIndex(cmdSelIdx); }
    }
  });

  // ==================== SLIDE-OVER DETAIL DRAWERS ====================
  function openDrawer(type, id) {
    appState.drawer = { type, id };
    renderDrawer();
    document.getElementById('slide-drawer-backdrop').classList.add('open');
  }
  function closeDrawer() {
    appState.drawer = null;
    document.getElementById('slide-drawer-backdrop').classList.remove('open');
  }

  function renderDrawer() {
    if (!appState.drawer) return;
    const { type, id } = appState.drawer;
    const titleEl = document.getElementById('drawer-title');
    const subEl = document.getElementById('drawer-sub');
    const bodyEl = document.getElementById('drawer-body');

    if (type === 'ENQUIRY') {
      const e = appState.enquiries.find((x) => x.id === id);
      if (!e) return closeDrawer();
      titleEl.textContent = e.fullName;
      subEl.textContent = fmtEnum(e.source) + ' • ' + e.phone + ' • ' + fmtEnum(e.status);
      const enqStageIdx = e.status === 'CONVERTED' ? 2 : (e.status === 'TRIAL_SCHEDULED' || e.status === 'READY_TO_ADMIT') ? 1 : 0;
      bodyEl.innerHTML = '' +
        renderRoadProgressTimeline(
          [{ key: 'ENQ', label: 'Enquiry' }, { key: 'TRIAL', label: 'Trial / Review' }, { key: 'ADMIT', label: 'Admitted' }],
          enqStageIdx,
          'Enquiry Conversion Progress'
        ) +
        '<div class="card"><h3>Follow-Up Timeline</h3>' +
          (e.followUps.length ? e.followUps.map((f) => '<div style="padding:8px 0;border-bottom:1px solid var(--border);"><div class="sub tabular">' + fmtIST(f.at) + ' • ' + fmtEnum(f.channel) + '</div><div>' + esc(f.note) + '</div></div>').join('') : '<div class="sub">No follow-ups logged yet.</div>') +
          '<div style="display:flex;gap:8px;margin-top:10px;">' +
            '<input class="text-input" id="fu-note-input" style="flex:1;" placeholder="Log call or WhatsApp note..." />' +
            '<button class="btn btn-sm primary" onclick="addEnquiryFollowUp(\\'' + e.id + '\\')">+ Log Note</button>' +
          '</div>' +
        '</div>' +
        '<div class="card"><h3>Digital Admission Signature</h3>' +
          '<canvas class="sig-canvas" id="enq-sig-canvas" width="460" height="130"></canvas>' +
          '<div style="display:flex;gap:8px;margin-top:8px;">' +
            '<button class="btn btn-sm" onclick="clearEnqSignature()">Clear</button>' +
            '<button class="btn btn-sm primary" onclick="saveEnqSignature(\\'' + e.id + '\\')">Save Signature</button>' +
          '</div>' +
          (e.signatureDataUrl ? '<div class="alert-box success" style="margin-top:8px;">✓ Signature captured on file.</div>' : '') +
        '</div>' +
        (e.status !== 'CONVERTED' ? '<div class="card"><h3>Convert to Learner (Direct Admission)</h3>' +
          '<div class="form-group"><label>Active Course Package</label><select class="select-input" id="conv-course">' +
            appState.courses.filter((c) => c.active === true).map((c) => '<option value="' + c.id + '">' + esc(c.name) + ' (' + fmtINR(c.totalPrice) + ')</option>').join('') +
          '</select></div>' +
          '<div class="form-group"><label>Assign Instructor (Gender Filter)</label><select class="select-input" id="conv-inst">' +
            appState.instructors.map((i) => '<option value="' + i.id + '">' + esc(i.fullName) + ' (' + fmtEnum(i.gender) + ')</option>').join('') +
          '</select></div>' +
          '<div class="form-grid">' +
            '<div class="form-group"><label>Login Username *</label><input class="text-input" id="conv-user" value="' + esc(e.fullName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)) + '" /></div>' +
            '<div class="form-group"><label>Initial Password *</label><input class="text-input" id="conv-pass" value="Drive@123" /></div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn" onclick="scheduleTrialFromEnquiry(\\'' + e.id + '\\')">Schedule Trial Drive</button>' +
            '<button class="btn primary" onclick="convertEnquiryToLearner(\\'' + e.id + '\\')">1-Click Convert to Learner</button>' +
          '</div>' +
        '</div>' : '<div class="alert-box success">✓ Already converted to active Learner.</div>');
      setTimeout(initSignatureCanvas, 30);
    }

    if (type === 'LEARNER') {
      const l = appState.learners.find((x) => x.id === id);
      if (!l) return closeDrawer();
      const inst = getInstructor(l.instructorId);
      const pct = Math.round((l.lessonsCompleted / Math.max(1, l.lessonsTotal)) * 100);
      const invs = appState.invoices.filter((i) => i.learnerId === l.id);
      titleEl.textContent = l.fullName;
      subEl.textContent = l.phone + ' • ' + (l.email || 'No email') + ' • ' + fmtEnum(l.licenceStage);
      const curStageIdx = Math.max(0, LICENCE_STAGES.findIndex((s) => s.key === l.licenceStage));
      bodyEl.innerHTML = '' +
        renderRoadProgressTimeline(LICENCE_STAGES, curStageIdx, '7-Stage Licence Progress') +
        '<div class="card"><h3>Course Progress (' + l.lessonsCompleted + ' / ' + l.lessonsTotal + ' lessons)</h3>' +
          '<div class="progress-track" style="margin-bottom:8px;"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="sub">Instructor: <strong>' + esc(inst ? inst.fullName : '—') + '</strong> • Mock Test Readiness: <strong>' + l.mockReadiness + '%</strong></div>' +
        '</div>' +
        '<div class="card"><h3>Skill Assessment Scores</h3>' +
          Object.entries(l.skills).map(([k, v]) => '<div class="bar-row"><span class="bar-label">' + fmtEnum(k) + '</span><div class="bar-track"><div class="progress-fill" style="width:' + Math.round((v / 5) * 100) + '%"></div></div><span class="bar-val">' + v.toFixed(1) + ' / 5.0</span></div>').join('') +
        '</div>' +
        '<div class="card"><h3>Documents &amp; Verification</h3>' +
          (l.documents || []).map((d, idx) => {
            const tone = d.status === 'VERIFIED' ? 'success' : d.status === 'REJECTED' ? 'danger' : 'warning';
            const canVerify = appState.role === 'ADMIN' || appState.role === 'OFFICE';
            return '<div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;flex-direction:column;gap:6px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                '<span><strong>' + esc(d.name) + '</strong>' + (d.fileName ? ' <span class="sub">(' + esc(d.fileName) + ')</span>' : '') + '</span>' +
                '<span class="pill ' + tone + '">' + fmtEnum(d.status) + '</span>' +
              '</div>' +
              (d.rejectionReason ? '<div class="sub text-danger">Reason: ' + esc(d.rejectionReason) + '</div>' : '') +
              '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                (d.dataUrl ? '<button class="btn btn-sm" onclick="previewLearnerDoc(\\'' + l.id + '\\',' + idx + ')">👁 Preview</button>' : '<span class="sub">Awaiting upload</span>') +
                (canVerify ? '<button class="btn btn-sm success" ' + (d.status === 'VERIFIED' ? 'disabled title="Already verified"' : 'onclick="verifyLearnerDoc(\\'' + l.id + '\\',' + idx + ')"') + '>✓ Verify / Approve</button><button class="btn btn-sm danger" onclick="rejectLearnerDoc(\\'' + l.id + '\\',' + idx + ')">✕ Reject</button>' : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="card"><h3>Invoices</h3>' +
          invs.map((i) => '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);"><strong class="tabular">' + esc(i.invoiceNumber) + '</strong><span>' + fmtINR(i.grandTotal) + ' • <span class="pill ' + (i.status === 'PAID' ? 'success' : 'warning') + '">' + fmtEnum(i.status) + '</span></span></div>').join('') +
        '</div>' +
        ((appState.role === 'ADMIN' || appState.role === 'OFFICE') ? '<div class="card"><h3>Account Credentials</h3><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn btn-sm" onclick="openResetPasswordModal(\\'' + l.id + '\\', \\'' + esc(l.fullName) + '\\', \\'learner\\')">🔑 Reset Learner Password</button><button class="btn btn-sm danger" onclick="confirmDeleteLearner(\\'' + l.id + '\\', \\'' + esc(l.fullName) + '\\')">🗑 Delete Learner</button></div></div>' : '');
    }

    if (type === 'INSTRUCTOR') {
      const i = appState.instructors.find((x) => x.id === id);
      if (!i) return closeDrawer();
      const learners = appState.learners.filter((l) => l.instructorId === i.id);
      const veh = getVehicle(i.assignedVehicleId);
      titleEl.textContent = i.fullName;
      subEl.textContent = i.employeeId + ' • ' + fmtEnum(i.gender) + ' • ' + fmtEnum(i.status);
      bodyEl.innerHTML = '' +
        '<div class="card"><h3>Agreement & Assignment</h3>' +
          '<div class="sub">Payout: <strong>' + fmtINR(i.payoutRate) + ' (' + fmtEnum(i.payoutType) + ')</strong></div>' +
          '<div class="sub" style="margin-top:4px;">Assigned Vehicle: <strong>' + esc(veh ? veh.registrationNumber + ' (' + veh.make + ' ' + veh.model + ')' : 'None') + '</strong></div>' +
          '<div class="sub" style="margin-top:4px;">Completed Lessons: <strong>' + i.completedLessonsCount + '</strong></div>' +
        '</div>' +
        '<div class="card"><h3>Assigned Learners (' + learners.length + ')</h3>' +
          learners.map((l) => '<div style="padding:8px 0;border-bottom:1px solid var(--border);"><strong>' + esc(l.fullName) + '</strong><div class="sub">' + l.lessonsCompleted + '/' + l.lessonsTotal + ' lessons • ' + fmtEnum(l.licenceStage) + '</div></div>').join('') +
        '</div>' +
        ((appState.role === 'ADMIN' || appState.role === 'OFFICE') ? '<div class="card"><h3>Account Credentials</h3><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn btn-sm" onclick="openResetPasswordModal(\\'' + i.id + '\\', \\'' + esc(i.fullName) + '\\', \\'instructor\\')">🔑 Reset Instructor Password</button><button class="btn btn-sm danger" onclick="confirmDeleteInstructor(\\'' + i.id + '\\', \\'' + esc(i.fullName) + '\\')">🗑 Delete Instructor</button></div></div>' : '');
    }

    if (type === 'VEHICLE') {
      const v = appState.vehicles.find((x) => x.id === id);
      if (!v) return closeDrawer();
      titleEl.textContent = v.registrationNumber;
      subEl.textContent = v.make + ' ' + v.model + ' (' + v.year + ') • ' + fmtEnum(v.status);
      bodyEl.innerHTML = '' +
        '<div class="card"><h3>Log Fuel / Maintenance Expense</h3>' +
          '<div class="form-grid">' +
            '<div class="form-group"><label>Type</label><select class="select-input" id="v-exp-type"><option value="FUEL">Fuel</option><option value="MAINTENANCE">Maintenance</option></select></div>' +
            '<div class="form-group"><label>Amount (₹)</label><input class="text-input" id="v-exp-amt" type="number" value="1000" /></div>' +
          '</div>' +
          '<button class="btn btn-sm primary" onclick="logVehicleExpense(\\'' + v.id + '\\')">Log Expense</button>' +
        '</div>' +
        '<div class="card"><h3>Breakdown & Status Controls</h3>' +
          (v.status === 'ACTIVE'
            ? '<button class="btn btn-sm danger" onclick="reportVehicleBreakdown(\\'' + v.id + '\\')">⚠ Report Breakdown / Mark Under Maintenance</button>'
            : '<button class="btn btn-sm success" onclick="markVehicleActive(\\'' + v.id + '\\')">✓ Mark Cleared & Active</button>') +
        '</div>' +
        '<div class="card"><h3>Traffic Fine Attribution</h3>' +
          (v.fines.length ? v.fines.map((f) => '<div style="padding:6px 0;border-bottom:1px solid var(--border);"><strong>' + esc(f.reason) + '</strong><div class="sub">' + fmtINR(f.amount) + ' • Attributed to: ' + fmtEnum(f.attributedTo) + '</div></div>').join('') : '<div class="sub">No traffic fines recorded.</div>') +
          '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">' +
            '<input class="text-input" id="v-fine-reason" placeholder="Violation reason..." style="flex:1;" />' +
            '<select class="select-input" id="v-fine-attr"><option value="INSTRUCTOR">Instructor</option><option value="LEARNER">Learner</option><option value="SCHOOL">School</option></select>' +
            '<button class="btn btn-sm" onclick="addVehicleFine(\\'' + v.id + '\\')">+ Record Fine</button>' +
          '</div>' +
        '</div>';
    }
  }

  // ==================== SIGNATURE PAD ====================
  let sigDrawing = false;
  let sigHasStroke = false;
  function initSignatureCanvas() {
    const canvas = document.getElementById('enq-sig-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0F172A';
    sigHasStroke = false;
    const getPos = (ev) => {
      const r = canvas.getBoundingClientRect();
      const t = ev.touches ? ev.touches[0] : ev;
      return { x: (t.clientX - r.left) * (canvas.width / r.width), y: (t.clientY - r.top) * (canvas.height / r.height) };
    };
    const start = (ev) => { sigDrawing = true; sigHasStroke = true; const p = getPos(ev); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (ev) => { if (!sigDrawing) return; ev.preventDefault(); const p = getPos(ev); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { sigDrawing = false; };
    canvas.onmousedown = start; canvas.onmousemove = move; window.onmouseup = end;
    canvas.ontouchstart = start; canvas.ontouchmove = move; canvas.ontouchend = end;
  }
  function clearEnqSignature() {
    const canvas = document.getElementById('enq-sig-canvas');
    if (canvas) { canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); sigHasStroke = false; }
  }
  function saveEnqSignature(id) {
    const canvas = document.getElementById('enq-sig-canvas');
    if (!canvas || !sigHasStroke) return toast('Please draw a signature first', 'error');
    const e = appState.enquiries.find((x) => x.id === id);
    if (e) { e.signatureDataUrl = canvas.toDataURL('image/png'); saveState(); toast('Digital signature saved', 'success'); renderDrawer(); }
  }

  // ==================== WORKFLOW ACTIONS ====================
  function openEnquiryModal() {
    showDynamicModal('New Prospect Enquiry', '' +
      '<form onsubmit="submitNewEnquiry(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Full Name *</label><input class="text-input" id="m-enq-name" required placeholder="e.g. Siddharth Rao" /></div>' +
          '<div class="form-group"><label>Phone *</label><input class="text-input" id="m-enq-phone" required placeholder="+919876543210" oninput="checkEnquiryDuplicate()" /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Email</label><input class="text-input" id="m-enq-email" type="email" placeholder="name@example.com" oninput="checkEnquiryDuplicate()" /></div>' +
          '<div class="form-group"><label>Source</label><select class="select-input" id="m-enq-src"><option value="WALK_IN">Walk-In</option><option value="WEBSITE">Website</option><option value="REFERRAL">Referral</option></select></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Existing Licence Status</label><select class="select-input" id="m-enq-ll"><option value="NONE">No Prior Licence</option><option value="HAS_LL">Learner\\'s Licence Active</option><option value="HAS_DL">Active Driving Licence</option></select></div>' +
          '<div class="form-group"><label>Preferred Transmission</label><select class="select-input" id="m-enq-tr"><option value="MANUAL">Manual</option><option value="AUTOMATIC">Automatic</option></select></div>' +
        '</div>' +
        '<div id="m-enq-dup-warn"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
          '<button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button>' +
          '<button type="submit" class="btn primary">Save Enquiry</button>' +
        '</div>' +
      '</form>'
    );
  }

  function checkEnquiryDuplicate() {
    const phone = (document.getElementById('m-enq-phone').value || '').trim();
    const email = (document.getElementById('m-enq-email').value || '').trim().toLowerCase();
    const dup = appState.enquiries.find((e) => (phone && e.phone === phone) || (email && e.email && e.email.toLowerCase() === email)) ||
                appState.learners.find((l) => (phone && l.phone === phone) || (email && l.email && l.email.toLowerCase() === email));
    document.getElementById('m-enq-dup-warn').innerHTML = dup ? '<div class="alert-box warning">⚠ Possible duplicate: <strong>' + esc(dup.fullName) + '</strong> already exists with this contact.</div>' : '';
  }

  function submitNewEnquiry(ev) {
    ev.preventDefault();
    const fullName = document.getElementById('m-enq-name').value.trim();
    const phone = document.getElementById('m-enq-phone').value.trim();
    const email = document.getElementById('m-enq-email').value.trim();
    appState.enquiries.unshift({
      id: 'enq-' + Date.now(),
      fullName,
      phone,
      email,
      source: document.getElementById('m-enq-src').value,
      existingLicenceStatus: document.getElementById('m-enq-ll').value,
      preferredTransmission: document.getElementById('m-enq-tr').value,
      interestedCourseId: 'crs-car-20',
      status: 'NEW',
      createdAt: new Date().toISOString(),
      signatureDataUrl: '',
      followUps: [],
    });
    saveState();
    closeDynamicModal();
    toast('Enquiry created for ' + fullName, 'success');
    renderPage();
  }

  function addEnquiryFollowUp(id) {
    const inp = document.getElementById('fu-note-input');
    const note = (inp.value || '').trim();
    if (!note) return;
    const e = appState.enquiries.find((x) => x.id === id);
    if (e) {
      e.followUps.unshift({ id: 'fu-' + Date.now(), at: new Date().toISOString(), channel: 'PHONE', note });
      if (e.status === 'NEW') e.status = 'FOLLOW_UP';
      saveState();
      toast('Follow-up logged', 'success');
      renderDrawer();
      renderPage();
    }
  }

  function scheduleTrialFromEnquiry(id) {
    const e = appState.enquiries.find((x) => x.id === id);
    if (!e) return;
    e.status = 'TRIAL_SCHEDULED';
    saveState();
    toast('Trial drive scheduled for ' + e.fullName, 'success');
    renderDrawer();
    renderPage();
  }

  async function convertEnquiryToLearner(id) {
    const e = appState.enquiries.find((x) => x.id === id);
    if (!e) return;
    const courseId = document.getElementById('conv-course').value;
    const instId = document.getElementById('conv-inst').value;
    const username = (document.getElementById('conv-user')?.value || '').trim();
    const password = (document.getElementById('conv-pass')?.value || '').trim();
    const crs = getCourse(courseId) || appState.courses.find((c) => c.active) || appState.courses[0];
    const newStuId = 'stu-' + Date.now();
    if (username && password) {
      const ok = await provisionAccountOnServer({ username, password, role: 'learner', full_name: e.fullName, phone: e.phone, email: e.email, linked_entity_id: newStuId });
      if (!ok) return;
    }
    appState.learners.unshift({
      id: newStuId,
      fullName: e.fullName,
      phone: e.phone,
      email: e.email,
      courseId: crs.id,
      instructorId: instId,
      lessonsTotal: crs.lessonCount,
      lessonsCompleted: 0,
      existingLicenceStatus: e.existingLicenceStatus,
      licenceStage: e.existingLicenceStatus === 'HAS_LL' ? 'WAITING_LL_PERIOD' : 'LL_APPLICATION',
      llNumber: '',
      llIssueDate: '',
      llValidUntil: '',
      dlNumber: '',
      mockReadiness: 0,
      skills: { clutch: 0, steering: 0, braking: 0, lane: 0, parking: 0 },
      attendance: [],
      documents: [{ name: 'Admission Signature', status: e.signatureDataUrl ? 'VERIFIED' : 'PENDING' }],
    });
    const invNum = 'INV-2026-00' + (appState.invoices.length + 1);
    appState.invoices.unshift({
      id: 'inv-' + Date.now(),
      invoiceNumber: invNum,
      learnerId: newStuId,
      title: crs.name,
      schoolFeesSubtotal: crs.basePrice,
      gstAmount: Math.round(crs.basePrice * crs.gstPercent / 100),
      govtFees: crs.requiresLicenceTrack ? 1500 : 0,
      grandTotal: crs.totalPrice + (crs.requiresLicenceTrack ? 1500 : 0),
      status: 'UNPAID',
      issuedAt: new Date().toISOString(),
      paidAt: '',
      paymentMethod: '',
      utrNumber: '',
      proofScreenshot: '',
      rejectionReason: '',
      lines: [{ desc: crs.name, category: crs.productType === 'COURSE_PACKAGE' ? 'COURSE_FEE' : 'EXTRA_LESSON', isGovt: false, amount: crs.basePrice, gst: Math.round(crs.basePrice * crs.gstPercent / 100) }],
    });
    e.status = 'CONVERTED';
    saveState();
    toast(e.fullName + ' admitted & invoice ' + invNum + ' generated', 'success');
    renderDrawer();
    renderPage();
    if (username && password) showCredentialSlip(e.fullName, 'Learner', username, password);
  }

  function openAddLearnerModal() {
    const activeCourses = appState.courses.filter((c) => c.active === true);
    showDynamicModal('Add New Learner & Issue Login', '' +
      '<form onsubmit="submitAddLearner(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Full Name *</label><input class="text-input" id="m-stu-name" required /></div>' +
          '<div class="form-group"><label>Phone *</label><input class="text-input" id="m-stu-phone" required placeholder="+9198..." /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Active Course *</label><select class="select-input" id="m-stu-crs">' + activeCourses.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
          '<div class="form-group"><label>Instructor</label><select class="select-input" id="m-stu-inst">' + appState.instructors.map((i) => '<option value="' + i.id + '">' + esc(i.fullName) + ' (' + fmtEnum(i.gender) + ')</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="alert-box info" style="margin:6px 0 10px;"><strong>Account Credentials</strong> — Issued for Learner Portal login</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Username *</label><input class="text-input" id="m-stu-user" required minlength="3" placeholder="e.g. kavya01" /></div>' +
          '<div class="form-group"><label>Initial Password *</label><input class="text-input" id="m-stu-pass" required minlength="3" value="Drive@123" /></div>' +
        '</div>' +
        '<div id="m-stu-err" class="form-error"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Add Learner & Save Login</button></div>' +
      '</form>'
    );
  }
  async function submitAddLearner(ev) {
    ev.preventDefault();
    const crs = getCourse(document.getElementById('m-stu-crs').value) || appState.courses.find((c) => c.active);
    const fullName = document.getElementById('m-stu-name').value.trim();
    const phone = document.getElementById('m-stu-phone').value.trim();
    const username = document.getElementById('m-stu-user').value.trim();
    const password = document.getElementById('m-stu-pass').value;
    const newId = 'stu-' + Date.now();
    const ok = await provisionAccountOnServer({ username, password, role: 'learner', full_name: fullName, phone, email: '', linked_entity_id: newId }, 'm-stu-err');
    if (!ok) return;
    appState.learners.unshift({
      id: newId,
      fullName,
      phone,
      email: '',
      courseId: crs ? crs.id : '',
      instructorId: document.getElementById('m-stu-inst').value,
      lessonsTotal: crs ? crs.lessonCount : 0,
      lessonsCompleted: 0,
      existingLicenceStatus: 'NONE',
      licenceStage: 'LL_APPLICATION',
      llNumber: '', llIssueDate: '', llValidUntil: '', dlNumber: '',
      mockReadiness: 0,
      skills: { clutch: 0, steering: 0, braking: 0, lane: 0, parking: 0 },
      attendance: [],
      documents: [{ name: 'ID Proof', status: 'PENDING' }],
    });
    if (crs) {
      const gstAmt = Math.round((crs.basePrice * crs.gstPercent) / 100);
      const govtAmt = crs.requiresLicenceTrack ? 1500 : 0;
      const invNum = 'INV-2026-00' + (appState.invoices.length + 1);
      appState.invoices.unshift({
        id: 'inv-' + Date.now(),
        invoiceNumber: invNum,
        learnerId: newId,
        title: crs.name + (govtAmt ? ' + RTO Fees' : ''),
        schoolFeesSubtotal: crs.basePrice,
        gstAmount: gstAmt,
        govtFees: govtAmt,
        grandTotal: crs.basePrice + gstAmt + govtAmt,
        status: 'UNPAID',
        issuedAt: new Date().toISOString(),
        paidAt: '',
        paymentMethod: '', utrNumber: '', proofScreenshot: '', rejectionReason: '',
        lines: [
          { desc: crs.name, category: crs.productType === 'COURSE_PACKAGE' ? 'COURSE_FEE' : 'EXTRA_LESSON', isGovt: false, amount: crs.basePrice, gst: gstAmt },
          ...(govtAmt ? [{ desc: 'RTO LL + DL Statutory Fee', category: 'GOVT_FEE', isGovt: true, amount: govtAmt, gst: 0 }] : []),
        ],
      });
    }
    saveState();
    closeDynamicModal();
    toast('Learner ' + fullName + ' added' + (crs ? ' & GST invoice generated' : ''), 'success');
    renderPage();
    showCredentialSlip(fullName, 'Learner', username, password);
  }

  function openAddInstructorModal() {
    showDynamicModal('Add Instructor & Issue Login', '' +
      '<form onsubmit="submitAddInstructor(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Employee ID *</label><input class="text-input" id="m-inst-emp" required placeholder="EMP-103" /></div>' +
          '<div class="form-group"><label>Full Name *</label><input class="text-input" id="m-inst-name" required /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Phone *</label><input class="text-input" id="m-inst-phone" required /></div>' +
          '<div class="form-group"><label>Gender</label><select class="select-input" id="m-inst-gen"><option value="FEMALE">Female</option><option value="MALE">Male</option><option value="OTHER">Other</option></select></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Payout Model</label><select class="select-input" id="m-inst-paytype"><option value="PER_LESSON">Per Lesson</option><option value="MONTHLY_FIXED">Monthly Fixed</option><option value="PERCENTAGE">Percentage Split</option></select></div>' +
          '<div class="form-group"><label>Rate (₹)</label><input class="text-input" id="m-inst-rate" type="number" value="350" required /></div>' +
        '</div>' +
        '<div class="alert-box info" style="margin:6px 0 10px;"><strong>Account Credentials</strong> — Issued for Instructor Workspace login</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Username *</label><input class="text-input" id="m-inst-user" required minlength="3" placeholder="e.g. meera" /></div>' +
          '<div class="form-group"><label>Initial Password *</label><input class="text-input" id="m-inst-pass" required minlength="3" value="Drive@123" /></div>' +
        '</div>' +
        '<div id="m-inst-err" class="form-error"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Save Instructor & Login</button></div>' +
      '</form>'
    );
  }
  async function submitAddInstructor(ev) {
    ev.preventDefault();
    const fullName = document.getElementById('m-inst-name').value.trim();
    const phone = document.getElementById('m-inst-phone').value.trim();
    const username = document.getElementById('m-inst-user').value.trim();
    const password = document.getElementById('m-inst-pass').value;
    const newId = 'inst-' + Date.now();
    const ok = await provisionAccountOnServer({ username, password, role: 'instructor', full_name: fullName, phone, email: '', linked_entity_id: newId }, 'm-inst-err');
    if (!ok) return;
    appState.instructors.push({
      id: newId,
      employeeId: document.getElementById('m-inst-emp').value.trim(),
      fullName,
      phone,
      gender: document.getElementById('m-inst-gen').value,
      categories: ['FOUR_WHEELER_CAR'],
      transmissions: ['MANUAL', 'AUTOMATIC'],
      status: 'ACTIVE',
      payoutType: document.getElementById('m-inst-paytype').value,
      payoutRate: Number(document.getElementById('m-inst-rate').value || 350),
      assignedVehicleId: 'veh-1',
      completedLessonsCount: 0,
    });
    saveState();
    closeDynamicModal();
    toast('Instructor ' + fullName + ' added & credentials saved', 'success');
    renderPage();
    showCredentialSlip(fullName, 'Instructor', username, password);
  }

  function openCourseModal(id) {
    const existing = id ? getCourse(id) : null;
    const featsText = existing && Array.isArray(existing.features) ? existing.features.join('\\n') : '';
    showDynamicModal(existing ? 'Edit Course / Product' : 'Create Plan / Course', '' +
      '<form onsubmit="submitCourseModal(event, \\'' + (id || '') + '\\')">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Product Code *</label><input class="text-input" id="m-crs-code" required value="' + esc(existing ? existing.code : '') + '" placeholder="LMV-20" /></div>' +
          '<div class="form-group"><label>Product Type</label><select class="select-input" id="m-crs-type">' +
            ['COURSE_PACKAGE', 'EXTRA_LESSON', 'REFRESHER_LESSON', 'TRIAL_LESSON', 'LICENCE_SERVICE', 'ADD_ON'].map((t) => '<option value="' + t + '" ' + (existing && existing.productType === t ? 'selected' : '') + '>' + fmtEnum(t) + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="form-group"><label>Course / Plan Name *</label><input class="text-input" id="m-crs-name" required value="' + esc(existing ? existing.name : '') + '" placeholder="e.g. Complete Car + Licence Bundle" /></div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Lesson Count *</label><input class="text-input" id="m-crs-cnt" type="number" required value="' + (existing ? existing.lessonCount : 20) + '" /></div>' +
          '<div class="form-group"><label>Duration (mins) *</label><input class="text-input" id="m-crs-dur" type="number" required value="' + (existing ? existing.durationMins : 45) + '" /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Base Price (₹) *</label><input class="text-input" id="m-crs-base" type="number" required value="' + (existing ? existing.basePrice : 8000) + '" /></div>' +
          '<div class="form-group"><label>GST %</label><input class="text-input" id="m-crs-gst" type="number" required value="' + (existing ? existing.gstPercent : 18) + '" /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Pass-Through Govt Fee (₹)</label><input class="text-input" id="m-crs-govt" type="number" min="0" value="' + (existing && existing.govtFee ? existing.govtFee : 0) + '" /></div>' +
          '<div class="form-group"><label>Status &amp; Highlight</label><div style="display:flex;gap:12px;align-items:center;height:36px;">' +
            '<label style="display:flex;gap:5px;align-items:center;font-size:0.82rem;margin:0;"><input type="checkbox" id="m-crs-active" ' + (!existing || existing.active ? 'checked' : '') + ' /> Active</label>' +
            '<label style="display:flex;gap:5px;align-items:center;font-size:0.82rem;margin:0;"><input type="checkbox" id="m-crs-popular" ' + (existing && existing.isPopular ? 'checked' : '') + ' /> Popular</label>' +
          '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:14px;flex-wrap:wrap;margin-bottom:10px;">' +
          '<label style="display:flex;gap:5px;align-items:center;font-size:0.8rem;"><input type="checkbox" id="m-crs-dual" ' + (!existing || existing.requiresDualControl ? 'checked' : '') + ' /> Dual Control</label>' +
          '<label style="display:flex;gap:5px;align-items:center;font-size:0.8rem;"><input type="checkbox" id="m-crs-sim" ' + (existing && existing.includesSimulator ? 'checked' : '') + ' /> Simulator</label>' +
          '<label style="display:flex;gap:5px;align-items:center;font-size:0.8rem;"><input type="checkbox" id="m-crs-theory" ' + (!existing || existing.includesTheory ? 'checked' : '') + ' /> Theory Prep</label>' +
          '<label style="display:flex;gap:5px;align-items:center;font-size:0.8rem;"><input type="checkbox" id="m-crs-lic" ' + (!existing || existing.requiresLicenceTrack ? 'checked' : '') + ' /> Licence Service</label>' +
        '</div>' +
        '<div class="form-group"><label>Included Features (one per line, optional)</label><textarea class="textarea-input" id="m-crs-feats" rows="3" placeholder="20 On-Road Practical Sessions&#10;RTO Mock Test Access&#10;LL &amp; DL Paperwork Support">' + esc(featsText) + '</textarea></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Save Product</button></div>' +
      '</form>'
    );
  }
  function submitCourseModal(ev, id) {
    ev.preventDefault();
    const basePrice = Number(document.getElementById('m-crs-base').value || 0);
    const gstPercent = Number(document.getElementById('m-crs-gst').value || 18);
    const govtFee = Number(document.getElementById('m-crs-govt')?.value || 0);
    const rawFeats = (document.getElementById('m-crs-feats')?.value || '').split(/\\r?\\n/).map((s) => s.trim()).filter(Boolean);
    const payload = {
      code: document.getElementById('m-crs-code').value.trim(),
      name: document.getElementById('m-crs-name').value.trim(),
      productType: document.getElementById('m-crs-type').value,
      lessonCount: Number(document.getElementById('m-crs-cnt').value || 1),
      durationMins: Number(document.getElementById('m-crs-dur').value || 45),
      basePrice,
      gstPercent,
      govtFee,
      totalPrice: Math.round(basePrice * (1 + gstPercent / 100)),
      requiresDualControl: Boolean(document.getElementById('m-crs-dual')?.checked),
      includesSimulator: Boolean(document.getElementById('m-crs-sim')?.checked),
      includesTheory: Boolean(document.getElementById('m-crs-theory')?.checked),
      requiresLicenceTrack: Boolean(document.getElementById('m-crs-lic')?.checked),
      isPopular: Boolean(document.getElementById('m-crs-popular')?.checked),
      active: Boolean(document.getElementById('m-crs-active')?.checked),
      features: rawFeats,
    };
    if (id) {
      const idx = appState.courses.findIndex((c) => c.id === id);
      if (idx >= 0) {
        const prev = appState.courses[idx];
        if (prev.basePrice !== payload.basePrice || prev.totalPrice !== payload.totalPrice) {
          appState.coursePriceLogs = appState.coursePriceLogs || [];
          appState.coursePriceLogs.unshift({
            id: 'cpl-' + Date.now(),
            courseId: prev.id,
            courseCode: payload.code,
            courseName: payload.name,
            previousBasePrice: prev.basePrice,
            newBasePrice: payload.basePrice,
            previousTotalPrice: prev.totalPrice,
            newTotalPrice: payload.totalPrice,
            updatedBy: (window.__authUser && window.__authUser.full_name) || 'Admin',
            updatedAt: new Date().toISOString(),
          });
        }
        appState.courses[idx] = { ...prev, ...payload };
      }
    } else {
      appState.courses.push({ id: 'crs-' + Date.now(), ...payload });
    }
    saveState();
    closeDynamicModal();
    toast('Course product saved', 'success');
    renderPage();
  }
  function toggleCourseActive(id) {
    const c = getCourse(id);
    if (c) { c.active = !c.active; saveState(); renderPage(); }
  }

  function openBookingModal() {
    const isLearner = appState.role === 'LEARNER';
    const activeVehs = appState.vehicles.filter((v) => v.status === 'ACTIVE');
    showDynamicModal(isLearner ? 'Self-Book Driving Lesson' : 'Schedule Lesson', '' +
      '<form onsubmit="submitBookingModal(event)">' +
        (!isLearner ? '<div class="form-group"><label>Learner *</label><select class="select-input" id="m-bkg-stu">' + appState.learners.map((l) => '<option value="' + l.id + '">' + esc(l.fullName) + '</option>').join('') + '</select></div>' : '') +
        '<div class="form-group"><label><input type="checkbox" id="m-bkg-fem" onchange="filterBookingInstructors()" /> Female Instructor Only</label></div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Instructor *</label><select class="select-input" id="m-bkg-inst">' + appState.instructors.map((i) => '<option value="' + i.id + '">' + esc(i.fullName) + ' (' + fmtEnum(i.gender) + ')</option>').join('') + '</select></div>' +
          '<div class="form-group"><label>Vehicle (Active Dual-Control) *</label><select class="select-input" id="m-bkg-veh">' + activeVehs.map((v) => '<option value="' + v.id + '">' + esc(v.registrationNumber + ' — ' + v.make + ' ' + v.model) + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="form-group"><label>Date & Start Time (IST) *</label><input class="text-input" id="m-bkg-dt" type="datetime-local" value="2026-12-22T07:30" required /></div>' +
        '<div class="form-group"><label><input type="checkbox" id="m-bkg-pickup" onchange="document.getElementById(\\'m-bkg-pickup-box\\').style.display=this.checked?\\'block\\':\\'none\\'" /> Request Pickup & Drop Service (GPS Tracked)</label></div>' +
        '<div id="m-bkg-pickup-box" style="display:none;"><div class="form-group"><label>Pickup Landmark / Address</label><input class="text-input" id="m-bkg-paddr" placeholder="e.g. Indiranagar 100ft Road Metro" /></div></div>' +
        '<div id="m-bkg-err" class="form-error"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Confirm Booking</button></div>' +
      '</form>'
    );
  }
  function filterBookingInstructors() {
    const femOnly = document.getElementById('m-bkg-fem').checked;
    const list = femOnly ? appState.instructors.filter((i) => i.gender === 'FEMALE') : appState.instructors;
    document.getElementById('m-bkg-inst').innerHTML = list.map((i) => '<option value="' + i.id + '">' + esc(i.fullName) + ' (' + fmtEnum(i.gender) + ')</option>').join('');
  }
  function submitBookingModal(ev) {
    ev.preventDefault();
    const learnerId = appState.role === 'LEARNER' ? appState.activeLearnerId : document.getElementById('m-bkg-stu').value;
    const instructorId = document.getElementById('m-bkg-inst').value;
    const vehicleId = document.getElementById('m-bkg-veh').value;
    const dtVal = document.getElementById('m-bkg-dt').value;
    if (!instructorId || !vehicleId) {
      document.getElementById('m-bkg-err').textContent = 'Please add an active instructor and vehicle first.';
      return;
    }
    const startUtc = new Date(dtVal + ':00+05:30');
    const endUtc = new Date(startUtc.getTime() + 45 * 60000);
    const istDateStr = dtVal.slice(0, 10);
    const onLeave = (appState.leaves || []).find((lv) => lv.instructorId === instructorId && istDateStr >= lv.startDate && istDateStr <= lv.endDate);
    if (onLeave) {
      document.getElementById('m-bkg-err').textContent = 'This instructor is marked On Leave / Absent on ' + istDateStr + '.';
      return;
    }
    const conflict = appState.bookings.find((b) =>
      b.status === 'CONFIRMED' &&
      Math.abs(new Date(b.startAtUtc).getTime() - startUtc.getTime()) < 45 * 60000 &&
      (b.instructorId === instructorId || b.vehicleId === vehicleId || b.learnerId === learnerId)
    );
    if (conflict) {
      document.getElementById('m-bkg-err').textContent = 'Schedule conflict detected for this instructor, vehicle, or learner at that time.';
      return;
    }
    const pickupRequired = Boolean(document.getElementById('m-bkg-pickup')?.checked);
    const pickupAddress = (document.getElementById('m-bkg-paddr')?.value || '').trim();
    if (pickupRequired && pickupAddress) {
      appState.gpsTracking.pickupLabel = pickupAddress;
    }
    appState.bookings.unshift({
      id: 'bkg-' + Date.now(),
      learnerId,
      instructorId,
      vehicleId,
      bookingType: 'PRACTICAL_LESSON',
      startAtUtc: startUtc.toISOString(),
      endAtUtc: endUtc.toISOString(),
      status: 'CONFIRMED',
      pickupRequired,
      pickupAddress,
      notes: 'Scheduled via ' + (appState.role === 'LEARNER' ? 'Learner Self-Booking' : 'Operations Calendar'),
    });
    saveState();
    closeDynamicModal();
    toast('Lesson booked for ' + fmtIST(startUtc.toISOString()), 'success');
    renderPage();
  }

  function cancelBookingById(id) {
    const b = appState.bookings.find((x) => x.id === id);
    if (!b) return;
    if (!confirm('Cancel this lesson booking?')) return;
    b.status = 'CANCELLED';
    saveState();
    toast('Lesson cancelled and slot released', 'success');
    renderPage();
  }

  function reassignDisruptedBooking(bookingId, newVehicleId) {
    const b = appState.bookings.find((x) => x.id === bookingId);
    const v = getVehicle(newVehicleId);
    if (!b || !v) return;
    b.vehicleId = newVehicleId;
    b.status = 'CONFIRMED';
    b.notes = 'Reassigned to backup vehicle ' + v.registrationNumber;
    pushNotification('LEARNER', 'NORMAL', 'Vehicle Updated for Upcoming Lesson', 'Your lesson was reassigned to ' + v.registrationNumber + ' (' + v.make + ' ' + v.model + ').', 'scheduling');
    pushNotification('INSTRUCTOR', 'NORMAL', 'Vehicle Reassigned', 'Lesson reassigned to ' + v.registrationNumber + '.', 'scheduling');
    saveState();
    toast('Booking reassigned to ' + v.registrationNumber + ' & alerts sent', 'success');
    renderPage();
  }

  // ==================== LESSON ASSESSMENT (INSTRUCTOR) ====================
  function openLessonAssessmentModal(bookingId) {
    showDynamicModal('Complete Lesson & Skill Assessment', '' +
      '<form onsubmit="submitLessonAssessment(event, \\'' + bookingId + '\\')">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Clutch Control (1–5)</label><input class="text-input" id="sk-clutch" type="number" min="1" max="5" step="0.5" value="4.5" /></div>' +
          '<div class="form-group"><label>Steering & Turns (1–5)</label><input class="text-input" id="sk-steer" type="number" min="1" max="5" step="0.5" value="4.5" /></div>' +
          '<div class="form-group"><label>Braking & Distance (1–5)</label><input class="text-input" id="sk-brake" type="number" min="1" max="5" step="0.5" value="4.5" /></div>' +
          '<div class="form-group"><label>Lane Discipline (1–5)</label><input class="text-input" id="sk-lane" type="number" min="1" max="5" step="0.5" value="4.0" /></div>' +
        '</div>' +
        '<div class="form-group"><label>Parking (1–5)</label><input class="text-input" id="sk-park" type="number" min="1" max="5" step="0.5" value="4.0" /></div>' +
        '<div class="form-group"><label>Instructor Feedback</label><textarea class="textarea-input" id="sk-notes" placeholder="Good clutch control on inclines..."></textarea></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Complete & Save Assessment</button></div>' +
      '</form>'
    );
  }
  function submitLessonAssessment(ev, bookingId) {
    ev.preventDefault();
    const b = appState.bookings.find((x) => x.id === bookingId);
    if (!b) return;
    b.status = 'COMPLETED';
    const l = getLearner(b.learnerId);
    if (l) {
      l.lessonsCompleted = Math.min(l.lessonsTotal, l.lessonsCompleted + 1);
      l.skills = {
        clutch: Number(document.getElementById('sk-clutch').value || 4),
        steering: Number(document.getElementById('sk-steer').value || 4),
        braking: Number(document.getElementById('sk-brake').value || 4),
        lane: Number(document.getElementById('sk-lane').value || 4),
        parking: Number(document.getElementById('sk-park').value || 4),
      };
    }
    const inst = getInstructor(b.instructorId);
    if (inst) inst.completedLessonsCount += 1;
    saveState();
    closeDynamicModal();
    toast('Lesson marked completed & learner skills updated', 'success');
    renderPage();
  }

  // ==================== FLEET ACTIONS ====================
  function openAddVehicleModal() {
    showDynamicModal('Add Fleet Vehicle', '' +
      '<form onsubmit="submitAddVehicle(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Registration Number *</label><input class="text-input" id="m-v-reg" required placeholder="KA01EF9012" /></div>' +
          '<div class="form-group"><label>Make & Model *</label><input class="text-input" id="m-v-model" required placeholder="Tata Tiago" /></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Year</label><input class="text-input" id="m-v-yr" type="number" value="2025" /></div>' +
          '<div class="form-group"><label>Transmission</label><select class="select-input" id="m-v-tr"><option value="MANUAL">Manual</option><option value="AUTOMATIC">Automatic</option></select></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Add Vehicle</button></div>' +
      '</form>'
    );
  }
  function submitAddVehicle(ev) {
    ev.preventDefault();
    const parts = document.getElementById('m-v-model').value.trim().split(' ');
    appState.vehicles.push({
      id: 'veh-' + Date.now(),
      registrationNumber: document.getElementById('m-v-reg').value.trim().toUpperCase(),
      make: parts[0] || 'Maruti',
      model: parts.slice(1).join(' ') || 'Swift',
      year: Number(document.getElementById('m-v-yr').value || 2025),
      transmission: document.getElementById('m-v-tr').value,
      hasDualControl: true,
      status: 'ACTIVE',
      odometerKm: 1200,
      runningKmSinceLog: 500,
      insuranceExpiry: '2027-12-31',
      pucExpiry: '2027-06-30',
      fines: [],
      breakdowns: [],
    });
    saveState();
    closeDynamicModal();
    toast('Vehicle added to fleet', 'success');
    renderPage();
  }

  function logVehicleExpense(vehicleId) {
    const amt = Number(document.getElementById('v-exp-amt').value || 0);
    const type = document.getElementById('v-exp-type').value;
    if (amt <= 0) return toast('Enter a valid amount', 'error');
    appState.disbursements.unshift({
      id: 'disb-' + Date.now(),
      number: 'DISB-2026-00' + (appState.disbursements.length + 1),
      type,
      payee: type === 'FUEL' ? 'Fuel Station' : 'Service Center',
      vehicleId,
      amount: amt,
      method: 'UPI',
      status: 'SETTLED',
      date: new Date().toISOString(),
    });
    saveState();
    toast('Expense logged & Cost/KM updated', 'success');
    renderPage();
  }
  function quickFuelLog(vehicleId) {
    appState.disbursements.unshift({
      id: 'disb-' + Date.now(),
      number: 'DISB-2026-00' + (appState.disbursements.length + 1),
      type: 'FUEL',
      payee: 'Fuel Station',
      vehicleId,
      amount: 1000,
      method: 'UPI',
      status: 'SETTLED',
      date: new Date().toISOString(),
    });
    saveState();
    toast('₹1,000 fuel expense logged', 'success');
  }
  function reportVehicleBreakdown(vehicleId) {
    const v = getVehicle(vehicleId);
    if (!v) return;
    v.status = 'BREAKDOWN';
    v.breakdowns.unshift({ id: 'bd-' + Date.now(), at: new Date().toISOString(), issue: 'Breakdown reported — inspection required', resolved: false });
    appState.bookings.forEach((b) => {
      if (b.vehicleId === vehicleId && b.status === 'CONFIRMED') b.status = 'DISRUPTED';
    });
    pushNotification('ADMIN', 'URGENT', 'Breakdown Reported (' + v.registrationNumber + ')', 'Affected lessons have been flagged for backup vehicle reassignment.', 'scheduling');
    saveState();
    toast('Breakdown reported & Admin alerted', 'error');
    renderAll();
  }
  function openBreakdownQuickModal() {
    const active = appState.vehicles.find((v) => v.status === 'ACTIVE');
    if (!active) return toast('No active vehicle to report', 'error');
    reportVehicleBreakdown(active.id);
  }
  function markVehicleActive(vehicleId) {
    const v = getVehicle(vehicleId);
    if (v) { v.status = 'ACTIVE'; saveState(); toast(v.registrationNumber + ' marked Active', 'success'); renderAll(); }
  }
  function addVehicleFine(vehicleId) {
    const v = getVehicle(vehicleId);
    const reason = (document.getElementById('v-fine-reason').value || '').trim();
    const attributedTo = document.getElementById('v-fine-attr').value;
    if (!v || !reason) return toast('Enter fine reason', 'error');
    v.fines.unshift({ id: 'fn-' + Date.now(), date: '2026-12-19', reason, amount: 500, attributedTo, settled: false });
    saveState();
    toast('Traffic fine recorded', 'success');
    renderDrawer();
  }

  // ==================== OFFICIAL TESTS ====================
  function openOfficialTestModal() {
    showDynamicModal('Record Official RTO Test', '' +
      '<form onsubmit="submitOfficialTest(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Learner</label><select class="select-input" id="m-tst-stu">' + appState.learners.map((l) => '<option value="' + l.id + '">' + esc(l.fullName) + '</option>').join('') + '</select></div>' +
          '<div class="form-group"><label>Test Type</label><select class="select-input" id="m-tst-type"><option value="LL_ONLINE_THEORY">LL Theory Test</option><option value="DL_PRACTICAL">DL Practical Test</option></select></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Result</label><select class="select-input" id="m-tst-res"><option value="PASS">Passed</option><option value="FAIL">Failed</option></select></div>' +
          '<div class="form-group"><label>Test-Day Vehicle</label><select class="select-input" id="m-tst-veh">' + appState.vehicles.map((v) => '<option value="' + v.id + '">' + esc(v.registrationNumber) + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Save Test Result</button></div>' +
      '</form>'
    );
  }
  function submitOfficialTest(ev) {
    ev.preventDefault();
    const learnerId = document.getElementById('m-tst-stu').value;
    const testType = document.getElementById('m-tst-type').value;
    const result = document.getElementById('m-tst-res').value;
    const l = getLearner(learnerId);
    const prevCount = appState.officialTests.filter((t) => t.learnerId === learnerId && t.testType === testType).length;
    appState.officialTests.unshift({
      id: 'tst-' + Date.now(),
      learnerId,
      testType,
      attemptNumber: prevCount + 1,
      vehicleCategory: 'FOUR_WHEELER_CAR',
      vehicleId: document.getElementById('m-tst-veh').value,
      scheduledAtUtc: new Date().toISOString(),
      result,
      score: result === 'PASS' ? 'Passed' : 'Retest Required',
    });
    if (l && result === 'PASS') {
      l.licenceStage = testType === 'DL_PRACTICAL' ? 'COMPLETED' : 'WAITING_LL_PERIOD';
      if (testType === 'DL_PRACTICAL') l.existingLicenceStatus = 'HAS_DL';
      pushNotification('LEARNER', 'NORMAL', fmtEnum(testType) + ' Passed!', 'Your licence progress has advanced to ' + fmtEnum(l.licenceStage) + '.', 'dashboard');
    }
    saveState();
    closeDynamicModal();
    toast('Official test result recorded', 'success');
    renderPage();
  }

  // ==================== FINANCE, UPI QR & VERIFICATION FLOW ====================
  function handleAdminQrUpload(ev) {
    const file = ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      appState.upiSettings.qrDataUrl = String(reader.result || '');
      saveState();
      toast('Official GPay / UPI QR uploaded & live for learners', 'success');
      renderPage();
    };
    reader.readAsDataURL(file);
  }
  function saveUpiSettings() {
    appState.upiSettings.upiId = document.getElementById('admin-upi-id').value.trim();
    appState.upiSettings.accountHolder = document.getElementById('admin-upi-name').value.trim();
    appState.upiSettings.instructions = document.getElementById('admin-upi-notes').value.trim();
    saveState();
    toast('UPI settings saved', 'success');
    renderPage();
  }
  function removeAdminQr() {
    appState.upiSettings.qrDataUrl = '';
    saveState();
    toast('QR image removed', 'success');
    renderPage();
  }

  let learnerProofDataUrl = '';
  function learnerEnrollCourse(courseId) {
    const course = getCourse(courseId);
    if (!course || !course.active) return toast('This course is not active', 'error');
    const u = window.__authUser;
    let stu = getLearner(appState.activeLearnerId);
    if (!stu) {
      const stuId = (u && u.linked_entity_id) || appState.activeLearnerId || ('stu-' + Date.now());
      stu = {
        id: stuId,
        fullName: (u && u.full_name) || 'Learner',
        phone: (u && u.phone) || '',
        email: (u && u.email) || '',
        address: '',
        vehicleChoice: 'CAR_ONLY',
        courseId: course.id,
        instructorId: '',
        lessonsTotal: course.lessonCount,
        lessonsCompleted: 0,
        existingLicenceStatus: 'NONE',
        licenceStage: 'ENQUIRY_ADMISSION',
        llNumber: '',
        dlNumber: '',
        mockReadiness: 0,
        skills: { clutch: 0, steering: 0, braking: 0, lane: 0, parking: 0 },
        attendance: [],
        documents: [],
      };
      appState.learners.unshift(stu);
      appState.activeLearnerId = stu.id;
    } else {
      stu.courseId = course.id;
      if (course.productType === 'COURSE_PACKAGE') {
        stu.lessonsTotal = Number(course.lessonCount || 20);
      } else {
        stu.lessonsTotal = Number(stu.lessonsTotal || 0) + Number(course.lessonCount || 1);
      }
    }

    const base = Number(course.basePrice || 0);
    const gst = Math.round((base * Number(course.gstPercent || 18)) / 100);
    const govt = Number(course.govtFee || 0);
    const inv = {
      id: 'inv-' + Date.now(),
      invoiceNumber: 'INV-' + new Date().getFullYear() + '-' + String(appState.invoices.length + 1).padStart(4, '0'),
      learnerId: stu.id,
      title: course.name,
      issuedAt: new Date().toISOString(),
      status: 'UNPAID',
      schoolFeesSubtotal: base,
      gstAmount: gst,
      govtFees: govt,
      grandTotal: base + gst + govt,
      lines: [
        { desc: course.name + ' (Base Fee)', amount: base, gst, isGovt: false, category: course.productType === 'COURSE_PACKAGE' ? 'COURSE_FEE' : 'ADD_ON' },
        ...(govt > 0 ? [{ desc: 'Govt / RTO Pass-Through Fee', amount: govt, gst: 0, isGovt: true, category: 'LICENCE_SERVICE' }] : []),
      ],
    };
    appState.invoices.unshift(inv);
    pushNotification('ADMIN', 'NORMAL', 'New Course Registration: ' + stu.fullName, 'Enrolled in ' + course.name + ' (' + inv.invoiceNumber + ').', 'students');
    pushNotification('OFFICE', 'NORMAL', 'New Course Registration: ' + stu.fullName, 'Enrolled in ' + course.name + ' (' + inv.invoiceNumber + ').', 'students');
    saveState();
    toast('Registered for ' + course.name + '! Invoice ' + inv.invoiceNumber + ' created.', 'success');
    renderPage();
  }

  function generateLearnerCourseInvoice() {
    const sel = document.getElementById('learner-self-inv-course');
    const courseId = sel ? sel.value : '';
    const course = getCourse(courseId) || (appState.courses || []).find((c) => c.active);
    if (!course) return toast('No active course selected', 'error');
    const stu = getLearner(appState.activeLearnerId);
    const learnerId = stu ? stu.id : (appState.activeLearnerId || 'stu-self');
    const base = Number(course.basePrice || 0);
    const gst = Math.round((base * Number(course.gstPercent || 18)) / 100);
    const govt = Number(course.govtFee || 0);
    const inv = {
      id: 'inv-' + Date.now(),
      invoiceNumber: 'INV-' + new Date().getFullYear() + '-' + String(appState.invoices.length + 1).padStart(4, '0'),
      learnerId,
      title: course.name,
      issuedAt: new Date().toISOString(),
      status: 'UNPAID',
      schoolFeesSubtotal: base,
      gstAmount: gst,
      govtFees: govt,
      grandTotal: base + gst + govt,
      lines: [
        { desc: course.name + ' (Base Fee)', amount: base, gst, isGovt: false, category: 'COURSE_FEE' },
        ...(govt > 0 ? [{ desc: 'Govt / RTO Pass-Through Fee', amount: govt, gst: 0, isGovt: true, category: 'LICENCE_SERVICE' }] : []),
      ],
    };
    appState.invoices.unshift(inv);
    if (stu && !stu.courseId) stu.courseId = course.id;
    saveState();
    toast('Invoice ' + inv.invoiceNumber + ' generated', 'success');
    renderPage();
    openUpiCheckoutModal(inv.id);
  }

  function openUpiCheckoutModal(invoiceId) {
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    learnerProofDataUrl = '';
    const upi = appState.upiSettings;
    showDynamicModal('Pay Invoice ' + inv.invoiceNumber + ' via GPay / UPI', '' +
      '<div class="grid-2">' +
        '<div style="text-align:center;padding:14px;background:var(--surface-subtle);border-radius:10px;">' +
          (upi.qrDataUrl
            ? '<img class="qr-preview-img" src="' + upi.qrDataUrl + '" alt="School UPI QR" />'
            : '<div style="padding:24px;border:1px dashed var(--border-strong);border-radius:8px;background:var(--surface-elevated);"><div style="font-size:2.2rem;">📱</div><div class="sub">School QR not uploaded yet.<br/>Use the UPI ID below to pay.</div></div>') +
          '<div style="margin-top:10px;"><strong>' + esc(upi.accountHolder) + '</strong></div>' +
          '<div style="display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px;">' +
            '<code style="background:var(--surface-elevated);padding:4px 8px;border-radius:4px;border:1px solid var(--border);">' + esc(upi.upiId) + '</code>' +
            '<button type="button" class="btn btn-sm" onclick="navigator.clipboard?.writeText(\\'' + esc(upi.upiId) + '\\');toast(\\'UPI ID copied\\', \\'success\\')">Copy</button>' +
          '</div>' +
          '<div style="margin-top:10px;font-size:1.25rem;font-weight:700;" class="tabular">' + fmtINR(inv.grandTotal) + '</div>' +
        '</div>' +
        '<form onsubmit="submitLearnerUpiProof(event, \\'' + inv.id + '\\')">' +
          '<div class="alert-box info" style="margin-bottom:10px;">' + esc(upi.instructions) + '</div>' +
          '<div class="form-group"><label>UPI App Used *</label><select class="select-input" id="lp-method"><option value="GPay">Google Pay (GPay)</option><option value="PhonePe">PhonePe</option><option value="Paytm">Paytm</option><option value="Other UPI">Other UPI</option></select></div>' +
          '<div class="form-group"><label>12-Digit UTR / Transaction Reference ID *</label><input class="text-input tabular" id="lp-utr" required minlength="6" placeholder="e.g. 435190821145" /></div>' +
          '<div class="form-group"><label>Upload Payment Screenshot</label><input class="text-input" style="padding-top:6px;" type="file" accept="image/*" onchange="handleLearnerProofFile(event)" /></div>' +
          '<div id="lp-preview"></div>' +
          '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Submit Payment Proof</button></div>' +
        '</form>' +
      '</div>',
      true
    );
  }
  function handleLearnerProofFile(ev) {
    const file = ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      learnerProofDataUrl = String(reader.result || '');
      document.getElementById('lp-preview').innerHTML = '<img src="' + learnerProofDataUrl + '" style="max-height:90px;border-radius:6px;border:1px solid var(--border);" />';
    };
    reader.readAsDataURL(file);
  }
  function submitLearnerUpiProof(ev, invoiceId) {
    ev.preventDefault();
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    inv.status = 'VERIFICATION_PENDING';
    inv.paymentMethod = document.getElementById('lp-method').value;
    inv.utrNumber = document.getElementById('lp-utr').value.trim();
    inv.proofScreenshot = learnerProofDataUrl;
    inv.rejectionReason = '';
    const l = getLearner(inv.learnerId);
    pushNotification('ADMIN', 'NORMAL', 'New UPI Payment Proof (' + inv.invoiceNumber + ')', (l ? l.fullName : 'Learner') + ' submitted ' + fmtINR(inv.grandTotal) + ' via ' + inv.paymentMethod + ' (UTR: ' + inv.utrNumber + ').', 'finance');
    saveState();
    closeDynamicModal();
    toast('Payment proof submitted for verification', 'success');
    renderPage();
  }

  function approveUpiPayment(invoiceId) {
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    inv.status = 'PAID';
    inv.paidAt = new Date().toISOString();
    pushNotification('LEARNER', 'NORMAL', 'Payment Approved (' + inv.invoiceNumber + ')', 'Your payment of ' + fmtINR(inv.grandTotal) + ' has been verified. GST Receipt is ready.', 'finance');
    saveState();
    toast('Payment approved & invoice marked Paid', 'success');
    renderPage();
  }
  function rejectUpiPayment(invoiceId) {
    const reason = prompt('Reason for rejection (e.g. UTR mismatch or blurry screenshot):', 'UTR number could not be verified in bank statement');
    if (reason === null) return;
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    inv.status = 'REJECTED';
    inv.rejectionReason = reason;
    pushNotification('LEARNER', 'URGENT', 'Payment Proof Rejected (' + inv.invoiceNumber + ')', reason, 'finance');
    saveState();
    toast('Payment proof rejected & learner notified', 'error');
    renderPage();
  }
  function recordAdminPayment(invoiceId) {
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    inv.status = 'PAID';
    inv.paidAt = new Date().toISOString();
    inv.paymentMethod = 'UPI / Cash';
    saveState();
    toast('Payment recorded for ' + inv.invoiceNumber, 'success');
    renderPage();
  }

  function openCreateInvoiceModal() {
    showDynamicModal('Create GST Invoice (Auto-Calculated)', '' +
      '<form onsubmit="submitCreateInvoice(event)">' +
        '<div class="form-group"><label>Learner *</label><select class="select-input" id="m-inv-stu" onchange="autoFillInvoiceFromLearner()">' + appState.learners.map((l) => '<option value="' + l.id + '">' + esc(l.fullName) + '</option>').join('') + '</select></div>' +
        '<div class="form-group"><label>Description *</label><input class="text-input" id="m-inv-desc" required /></div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>School Fee (₹) *</label><input class="text-input" id="m-inv-fee" type="number" required oninput="updateInvoiceModalPreview()" /></div>' +
          '<div class="form-group"><label>Pass-Through Govt Fee (₹)</label><input class="text-input" id="m-inv-govt" type="number" value="0" oninput="updateInvoiceModalPreview()" /></div>' +
        '</div>' +
        '<div class="alert-box info" id="m-inv-preview">GST (18%): ₹0.00 • Grand Total: ₹0.00</div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Issue Invoice</button></div>' +
      '</form>'
    );
    autoFillInvoiceFromLearner();
  }
  function autoFillInvoiceFromLearner() {
    const stuId = document.getElementById('m-inv-stu')?.value;
    const stu = getLearner(stuId);
    const crs = stu ? getCourse(stu.courseId) : null;
    if (crs) {
      document.getElementById('m-inv-desc').value = crs.name;
      document.getElementById('m-inv-fee').value = String(crs.basePrice || 0);
      document.getElementById('m-inv-govt').value = String(crs.requiresLicenceTrack ? 1500 : 0);
    } else {
      document.getElementById('m-inv-desc').value = 'Driving Lesson Fee';
      document.getElementById('m-inv-fee').value = '1000';
      document.getElementById('m-inv-govt').value = '0';
    }
    updateInvoiceModalPreview();
  }
  function updateInvoiceModalPreview() {
    const fee = Number(document.getElementById('m-inv-fee')?.value || 0);
    const govt = Number(document.getElementById('m-inv-govt')?.value || 0);
    const gst = Math.round(fee * 0.18);
    const el = document.getElementById('m-inv-preview');
    if (el) el.innerHTML = 'GST (18%): <strong class="tabular">' + fmtINR(gst) + '</strong> • Grand Total: <strong class="tabular">' + fmtINR(fee + gst + govt) + '</strong>';
  }
  function submitCreateInvoice(ev) {
    ev.preventDefault();
    const fee = Number(document.getElementById('m-inv-fee').value || 0);
    const govt = Number(document.getElementById('m-inv-govt').value || 0);
    const gst = Math.round(fee * 0.18);
    const num = 'INV-2026-00' + (appState.invoices.length + 1);
    const learnerId = document.getElementById('m-inv-stu').value;
    appState.invoices.unshift({
      id: 'inv-' + Date.now(),
      invoiceNumber: num,
      learnerId,
      title: document.getElementById('m-inv-desc').value.trim(),
      schoolFeesSubtotal: fee,
      gstAmount: gst,
      govtFees: govt,
      grandTotal: fee + gst + govt,
      status: 'UNPAID',
      issuedAt: new Date().toISOString(),
      paidAt: '',
      paymentMethod: '', utrNumber: '', proofScreenshot: '', rejectionReason: '',
      lines: [{ desc: document.getElementById('m-inv-desc').value.trim(), category: 'EXTRA_LESSON', isGovt: false, amount: fee, gst }],
    });
    pushNotification('LEARNER', 'NORMAL', 'New Invoice Issued: ' + num, 'Amount payable: ' + fmtINR(fee + gst + govt), 'finance');
    saveState();
    closeDynamicModal();
    toast('Invoice ' + num + ' issued', 'success');
    renderPage();
  }

  function openReceiptModal(invoiceId) {
    const inv = appState.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const l = getLearner(inv.learnerId);
    showDynamicModal('GST Tax Receipt — ' + inv.invoiceNumber, '' +
      '<div style="border:1px solid var(--border);border-radius:10px;padding:18px;background:var(--surface-elevated);">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
          '<div><strong style="font-size:1.05rem;">' + esc(getActiveSchoolName()) + '</strong><div class="sub">HQ Branch • GSTIN: 29ABCDE1234F1Z5</div></div>' +
          '<div style="text-align:right;"><span class="pill success">PAID RECEIPT</span><div class="sub tabular" style="margin-top:4px;">' + fmtIST(inv.paidAt || inv.issuedAt) + '</div></div>' +
        '</div>' +
        '<div class="sub" style="margin-bottom:10px;">Billed To: <strong>' + esc(l ? l.fullName : 'Learner') + '</strong> • Method: ' + esc(inv.paymentMethod || 'UPI') + (inv.utrNumber ? ' (UTR: ' + esc(inv.utrNumber) + ')' : '') + '</div>' +
        '<div class="table-wrap"><table><thead><tr><th>Description</th><th>Taxable / Govt</th><th>GST (18%)</th><th>Total</th></tr></thead><tbody>' +
          (inv.lines || []).map((ln) => '<tr><td>' + esc(ln.desc) + (ln.isGovt ? ' <span class="pill">Govt Pass-Through</span>' : '') + '</td><td class="tabular">' + fmtINR(ln.amount) + '</td><td class="tabular">' + fmtINR(ln.gst) + '</td><td class="tabular"><strong>' + fmtINR(ln.amount + ln.gst) + '</strong></td></tr>').join('') +
        '</tbody></table></div>' +
        '<div style="text-align:right;margin-top:12px;font-size:1.1rem;">Grand Total Paid: <strong class="tabular">' + fmtINR(inv.grandTotal) + '</strong></div>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;"><button class="btn" onclick="window.print()">🖨 Print Receipt</button><button class="btn primary" onclick="closeDynamicModal()">Close</button></div>'
    );
  }

  function openDisbursementModal() {
    showDynamicModal('Log Outgoing Disbursement', '' +
      '<form onsubmit="submitDisbursement(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Type</label><select class="select-input" id="m-d-type"><option value="VEHICLE_EXPENSE">Vehicle Expense</option><option value="FUEL">Fuel</option><option value="MAINTENANCE">Maintenance</option><option value="GOVT_FEE_REMITTANCE">Govt Fee Remittance</option></select></div>' +
          '<div class="form-group"><label>Vehicle (Optional)</label><select class="select-input" id="m-d-veh"><option value="">None (School Level)</option>' + appState.vehicles.map((v) => '<option value="' + v.id + '">' + esc(v.registrationNumber) + '</option>').join('') + '</select></div>' +
        '</div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Payee *</label><input class="text-input" id="m-d-payee" required placeholder="e.g. City Fuel Station" /></div>' +
          '<div class="form-group"><label>Amount (₹) *</label><input class="text-input" id="m-d-amt" type="number" required value="1500" /></div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Log Disbursement</button></div>' +
      '</form>'
    );
  }
  function submitDisbursement(ev) {
    ev.preventDefault();
    appState.disbursements.unshift({
      id: 'disb-' + Date.now(),
      number: 'DISB-2026-00' + (appState.disbursements.length + 1),
      type: document.getElementById('m-d-type').value,
      payee: document.getElementById('m-d-payee').value.trim(),
      vehicleId: document.getElementById('m-d-veh').value,
      amount: Number(document.getElementById('m-d-amt').value || 0),
      method: 'UPI',
      status: 'SETTLED',
      date: new Date().toISOString(),
    });
    saveState();
    closeDynamicModal();
    toast('Disbursement logged', 'success');
    renderPage();
  }

  // ==================== PAYROLL, MOCK TEST, EXPORTS ====================
  function buildDynamicPayrollItems() {
    return appState.instructors.map((inst) => {
      const completedFromBookings = appState.bookings.filter((b) => b.instructorId === inst.id && b.status === 'COMPLETED').length;
      const lessons = Math.max(inst.completedLessonsCount || 0, completedFromBookings);
      const rate = Number(inst.payoutRate || 0);
      const base = Number(inst.baseSalary || 0);
      let gross = 0;
      if (inst.payoutType === 'MONTHLY_FIXED') gross = base > 0 ? base : rate;
      else if (inst.payoutType === 'HYBRID') gross = base + (lessons * rate);
      else gross = lessons * rate;

      let deductions = 0;
      appState.vehicles.forEach((v) => {
        if (inst.assignedVehicleId === v.id) {
          (v.fines || []).forEach((f) => {
            if (f.attributedTo === 'INSTRUCTOR' && !f.settled) deductions += Number(f.amount || 0);
          });
        }
      });
      const bonus = 0;
      const net = Math.max(0, gross + bonus - deductions);
      return { instructorId: inst.id, lessons, rate, gross, bonus, deductions, net };
    });
  }

  function recalculatePayroll() {
    if (!appState.instructors.length) {
      toast('Add at least one instructor first to calculate payroll', 'error');
      return;
    }
    const items = buildDynamicPayrollItems();
    const nowIst = new Date(Date.now() + 330 * 60000);
    const monthLabel = nowIst.toLocaleString('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
    const existing = appState.payrollBatches[0];
    appState.payrollBatches = [{
      id: existing ? existing.id : ('pay-' + Date.now()),
      batchNumber: existing ? existing.batchNumber : ('PAY-' + nowIst.getUTCFullYear() + '-' + String(nowIst.getUTCMonth() + 1).padStart(2, '0')),
      period: monthLabel + ' (Calculated from Live Entries)',
      status: existing && existing.status === 'PAID' ? 'PAID' : 'CALCULATED',
      items,
    }];
    saveState();
    toast('Payroll calculated from entered instructors, lessons & fines', 'success');
    renderPage();
  }
  function advancePayrollStatus() {
    const batch = appState.payrollBatches[0];
    if (!batch) return;
    batch.status = batch.status === 'CALCULATED' ? 'APPROVED' : 'PAID';
    saveState();
    toast('Payroll batch marked ' + fmtEnum(batch.status), 'success');
    renderPage();
  }
  function openPayslipModal(instructorId) {
    const batch = appState.payrollBatches[0];
    const it = batch.items.find((x) => x.instructorId === instructorId) || batch.items[0];
    const inst = getInstructor(it.instructorId);
    showDynamicModal('Instructor Payslip — ' + (inst ? inst.fullName : ''), '' +
      '<div class="card">' +
        '<div class="sub">Period: <strong>' + esc(batch.period) + '</strong> • Batch: ' + esc(batch.batchNumber) + '</div>' +
        '<div style="margin-top:12px;display:flex;flex-direction:column;gap:8px;">' +
          '<div style="display:flex;justify-content:space-between;"><span>Completed Lessons (' + it.lessons + ' × ' + fmtINR(it.rate) + ')</span><strong class="tabular">' + fmtINR(it.gross) + '</strong></div>' +
          '<div style="display:flex;justify-content:space-between;"><span>Performance Bonus</span><strong class="tabular text-success">+' + fmtINR(it.bonus) + '</strong></div>' +
          '<div style="display:flex;justify-content:space-between;"><span>Fine / Adjustment Deductions</span><strong class="tabular text-danger">-' + fmtINR(it.deductions) + '</strong></div>' +
          '<hr style="border:none;border-top:1px solid var(--border);width:100%;" />' +
          '<div style="display:flex;justify-content:space-between;font-size:1.1rem;"><strong>Net Payable</strong><strong class="tabular text-success">' + fmtINR(it.net) + '</strong></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button class="btn" onclick="window.print()">🖨 Print</button><button class="btn primary" onclick="closeDynamicModal()">Close</button></div>'
    );
  }

  function requestAddOnInvoice(courseId) {
    const crs = getCourse(courseId);
    if (!crs) return;
    const num = 'INV-2026-00' + (appState.invoices.length + 1);
    appState.invoices.unshift({
      id: 'inv-' + Date.now(),
      invoiceNumber: num,
      learnerId: appState.activeLearnerId,
      title: crs.name,
      schoolFeesSubtotal: crs.basePrice,
      gstAmount: Math.round(crs.basePrice * crs.gstPercent / 100),
      govtFees: 0,
      grandTotal: crs.totalPrice,
      status: 'UNPAID',
      issuedAt: new Date().toISOString(),
      paidAt: '', paymentMethod: '', utrNumber: '', proofScreenshot: '', rejectionReason: '',
      lines: [{ desc: crs.name, category: 'ADD_ON', isGovt: false, amount: crs.basePrice, gst: Math.round(crs.basePrice * crs.gstPercent / 100) }],
    });
    saveState();
    toast('Add-on invoice ' + num + ' created! Redirecting to Fees & Receipts...', 'success');
    navigate('finance');
  }

  function selectMockAnswer(qId, idx) {
    if (mockQuizState.submitted) return;
    mockQuizState.answers[qId] = idx;
    renderPage();
  }
  function submitMockQuiz() {
    let score = 0;
    const qs = mockQuizState.batch || MOCK_TEST_QUESTIONS.slice(0, 25);
    qs.forEach((q) => { if (mockQuizState.answers[q.id] === q.correctIndex) score += 1; });
    mockQuizState.submitted = true;
    mockQuizState.score = score;
    const pct = Math.round((score / qs.length) * 100);
    appState.mockAttempts.unshift({
      id: 'ma-' + Date.now(),
      learnerId: appState.activeLearnerId,
      language: mockQuizState.lang,
      score,
      total: qs.length,
      percent: pct,
      at: new Date().toISOString(),
    });
    const stu = getLearner(appState.activeLearnerId);
    if (stu) stu.mockReadiness = Math.max(stu.mockReadiness, pct);
    saveState();
    toast('Mock test scored: ' + score + '/' + qs.length + ' (' + pct + '%)', 'success');
    renderPage();
  }
  async function resetMockQuiz() {
    mockQuizState.answers = {};
    mockQuizState.submitted = false;
    mockQuizState.score = 0;
    const shuffled = [...MOCK_TEST_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 25);
    try {
      const res = await fetch('/api/mock-test/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: 3 }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.questions) && data.questions.length) {
          mockQuizState.batch = [...data.questions, ...shuffled].slice(0, 25);
          toast('New randomized RTO test generated!', 'success');
          renderPage();
          return;
        }
      }
    } catch {}
    mockQuizState.batch = shuffled;
    toast('New randomized 25-question RTO test loaded!', 'success');
    renderPage();
  }
  function speakQuestion(qId) {
    const q = MOCK_TEST_QUESTIONS.find((x) => x.id === qId);
    if (!q || !window.speechSynthesis) return toast('Speech synthesis unavailable in this browser', 'error');
    const loc = q[mockQuizState.lang] || q.en;
    const u = new SpeechSynthesisUtterance(loc.question);
    u.lang = mockQuizState.lang === 'ml' ? 'ml-IN' : mockQuizState.lang === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  function exportDashboardCsv() {
    const m = computeAdminMetrics();
    const rows = [
      ['Metric', 'Value'],
      ['Date Preset', fmtEnum(appState.preset)],
      ['Active Learners', appState.learners.length],
      ['Operating Revenue (INR)', m.opRev.toFixed(2)],
      ['GST Collected (INR)', m.gstCollected.toFixed(2)],
      ['Govt Fees Collected (INR)', m.govtCollected.toFixed(2)],
      ['LL 1st Attempt Pass Rate', m.llRate],
      ['DL 1st Attempt Pass Rate', m.dlRate],
    ];
    const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'drivelog-executive-report.csv';
    a.click();
    toast('CSV report downloaded', 'success');
  }

  function openShareSummary() {
    const m = computeAdminMetrics();
    const text = getActiveSchoolName() + ' — Executive Summary (' + fmtEnum(appState.preset) + ')\\n' +
      'Active Learners: ' + appState.learners.length + '\\n' +
      'Operating Revenue (Excl. GST): ' + fmtINR(m.opRev) + '\\n' +
      'GST Collected: ' + fmtINR(m.gstCollected) + '\\n' +
      'LL 1st-Attempt Pass Rate: ' + m.llRate + '\\n' +
      'DL 1st-Attempt Pass Rate: ' + m.dlRate + '\\n' +
      'Generated: ' + fmtIST(new Date().toISOString());
    showDynamicModal('Share Executive Summary', '' +
      '<p class="sub">Zero-PII aggregate summary ready to copy and share.</p>' +
      '<pre id="share-sum-pre">' + esc(text) + '</pre>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;"><button class="btn" onclick="navigator.clipboard?.writeText(document.getElementById(\\'share-sum-pre\\').textContent);toast(\\'Summary copied to clipboard\\', \\'success\\')">Copy Summary</button><button class="btn primary" onclick="closeDynamicModal()">Done</button></div>'
    );
  }

  // ==================== AUTH, SIGNUP, DOC VERIFICATION & AI COACH ====================
  const INDIAN_STATES = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
    'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
    'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
    'Uttarakhand', 'West Bengal', 'Andaman and Nicobar Islands', 'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Jammu and Kashmir',
    'Ladakh', 'Lakshadweep', 'Puducherry',
  ];

  function populateIndianStates() {
    const opts = '<option value="">Select State / UT</option>' +
      INDIAN_STATES.map((s) => '<option value="' + esc(s) + '">' + esc(s) + '</option>').join('');
    ['su-state', 'sc-state'].forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.options.length <= 1) el.innerHTML = opts;
    });
  }

  async function loadSchoolDatalist() {
    try {
      const res = await fetch('/api/schools');
      if (!res.ok) return;
      const data = await res.json();
      const dl = document.getElementById('auth-school-datalist');
      if (dl && Array.isArray(data.schools)) {
        dl.innerHTML = data.schools.map((s) => '<option value="' + esc(s.school_name) + '"></option>').join('');
      }
    } catch {}
  }

  function openAuthFromHome(mode) {
    const home = document.getElementById('auth-home-view');
    const wm = document.getElementById('auth-hero-wordmark');
    const card = document.getElementById('auth-card');
    if (home) home.style.display = 'none';
    if (wm) wm.style.display = 'flex';
    if (card) card.style.display = 'block';
    switchAuthMode(mode || 'login');
  }

  function backToHomeView() {
    const home = document.getElementById('auth-home-view');
    const wm = document.getElementById('auth-hero-wordmark');
    const card = document.getElementById('auth-card');
    if (home) home.style.display = 'flex';
    if (wm) wm.style.display = 'none';
    if (card) card.style.display = 'none';
  }

  function switchAuthMode(mode) {
    populateIndianStates();
    document.querySelectorAll('#auth-mode-tabs .portal-tab-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    const card = document.getElementById('auth-card');
    if (card) card.classList.toggle('wide', mode === 'signup');
    document.getElementById('auth-login-form').style.display = mode === 'login' ? 'block' : 'none';
    const choiceWrap = document.getElementById('signup-choice-wrap');
    if (choiceWrap) choiceWrap.style.display = mode === 'signup' ? 'block' : 'none';
    if (mode === 'login') {
      document.getElementById('auth-signup-form').style.display = 'none';
      const scForm = document.getElementById('auth-school-signup-form');
      if (scForm) scForm.style.display = 'none';
    } else {
      switchSignupType(window.__signupType || 'learner');
    }
    document.getElementById('auth-docs-step').style.display = 'none';
    document.getElementById('auth-mode-tabs').style.display = 'grid';
    document.getElementById('auth-error').textContent = '';
    const suErr = document.getElementById('su-error');
    if (suErr) suErr.textContent = '';
    const scErr = document.getElementById('sc-error');
    if (scErr) scErr.textContent = '';
  }

  function switchSignupType(type) {
    window.__signupType = type;
    document.querySelectorAll('[data-signup-type]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-signup-type') === type);
    });
    document.getElementById('auth-signup-form').style.display = type === 'learner' ? 'block' : 'none';
    const scForm = document.getElementById('auth-school-signup-form');
    if (scForm) scForm.style.display = type === 'school' ? 'block' : 'none';
    if (type === 'learner') loadNearbySchoolsForSignup();
  }

  async function loadNearbySchoolsForSignup() {
    const stateEl = document.getElementById('su-state');
    const areaEl = document.getElementById('su-area');
    const listEl = document.getElementById('su-school-list');
    const hintEl = document.getElementById('su-school-hint');
    const hiddenEl = document.getElementById('su-school-id');
    if (!stateEl || !listEl || !hintEl) return;

    const state = stateEl.value.trim();
    const area = (areaEl?.value || '').trim();
    if (!state) {
      hiddenEl.value = '';
      hintEl.textContent = 'Select a State / UT to view registered driving schools.';
      listEl.innerHTML = '';
      return;
    }

    try {
      const res = await fetch('/api/schools?state=' + encodeURIComponent(state) + '&area=' + encodeURIComponent(area));
      const data = await res.json();
      const schools = Array.isArray(data.schools) ? data.schools : [];
      if (schools.length === 0) {
        hiddenEl.value = '';
        hintEl.textContent = 'No registered driving schools found in ' + state + ' yet.';
        listEl.innerHTML = '<div class="sub" style="padding:8px;border:1px dashed var(--border);border-radius:8px;text-align:center;">No schools registered in this state yet.</div>';
        return;
      }

      if (area && !data.exactAreaMatch) {
        hintEl.textContent = 'No schools in this exact area yet — showing registered schools in ' + state + '.';
      } else {
        hintEl.textContent = schools.length + ' registered driving school(s) found in ' + state + ':';
      }

      if (!schools.some((s) => s.id === hiddenEl.value)) {
        hiddenEl.value = schools.length === 1 ? schools[0].id : '';
      }

      listEl.innerHTML = schools.map((s) => {
        const selected = hiddenEl.value === s.id;
        return '<button type="button" class="school-select-card ' + (selected ? 'selected' : '') + '" onclick="selectSignupSchool(\\'' + s.id + '\\')">' +
          '<div>' +
            '<div style="font-weight:600;font-size:0.85rem;color:var(--text);">' + esc(s.school_name) + '</div>' +
            '<div class="sub">' + esc(s.city_area) + ', ' + esc(s.district) + ' — ' + esc(s.address) + ' (' + esc(s.pincode) + ')</div>' +
          '</div>' +
          '<span class="pill success" style="flex-shrink:0;">RTO Verified</span>' +
        '</button>';
      }).join('');
    } catch {
      hintEl.textContent = 'Unable to load driving schools right now.';
    }
  }

  function selectSignupSchool(schoolId) {
    const hiddenEl = document.getElementById('su-school-id');
    if (hiddenEl) hiddenEl.value = schoolId;
    loadNearbySchoolsForSignup();
  }

  function onSignupLicenceStatusChange() {
    const val = document.getElementById('su-lic-status').value;
    document.getElementById('su-ll-fields').style.display = val === 'HAS_LL' ? 'block' : 'none';
    document.getElementById('su-dl-fields').style.display = val === 'EXPIRED_DL' ? 'block' : 'none';
  }

  function togglePasswordVisibility(inputId, btnId) {
    const inp = document.getElementById(inputId || 'auth-password');
    const btn = document.getElementById(btnId || 'auth-pw-eye');
    if (!inp) return;
    const isPw = inp.type === 'password';
    inp.type = isPw ? 'text' : 'password';
    if (btn) btn.textContent = isPw ? '🙈' : '👁';
  }

  let povRafId = null;
  let povResizeHandler = null;

  function stopAuthPovCanvas() {
    if (povRafId) {
      cancelAnimationFrame(povRafId);
      povRafId = null;
    }
    if (povResizeHandler) {
      window.removeEventListener('resize', povResizeHandler);
      povResizeHandler = null;
    }
  }

  function initAuthPovCanvas() {
    const canvas = document.getElementById('auth-pov-canvas');
    if (!canvas || !canvas.getContext) return;
    stopAuthPovCanvas();
    const ctx = canvas.getContext('2d');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let w = 0, h = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    povResizeHandler = resize;
    window.addEventListener('resize', povResizeHandler);

    const clouds = [
      { x: 0.14, y: 0.18, r: 90, s: 0.008 },
      { x: 0.48, y: 0.13, r: 120, s: 0.006 },
      { x: 0.80, y: 0.21, r: 85, s: 0.009 },
    ];
    let zOffset = 0;
    let lastTs = performance.now();

    function drawFrame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (!reduced) zOffset = (zOffset + dt * 0.42) % 1;

      const horizonY = h * 0.44;
      const vpX = w * 0.5;

      // Sky gradient: Soft Sage Mist (#DCEADF) blending into golden-peach sunrise (#FCE4BE -> #F5C79B)
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, '#DCEADF');
      skyGrad.addColorStop(0.55, '#E9EBD6');
      skyGrad.addColorStop(0.84, '#FCE4BE');
      skyGrad.addColorStop(1, '#F5C79B');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Soft sun glow at vanishing point
      const sunGrad = ctx.createRadialGradient(vpX, horizonY, 8, vpX, horizonY, Math.max(w, h) * 0.34);
      sunGrad.addColorStop(0, 'rgba(255, 240, 210, 0.92)');
      sunGrad.addColorStop(0.35, 'rgba(252, 228, 190, 0.48)');
      sunGrad.addColorStop(1, 'rgba(245, 199, 155, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, horizonY + 2);

      // Translucent drifting morning clouds
      for (const c of clouds) {
        if (!reduced) c.x = (c.x + dt * c.s) % 1.25;
        const cx = (c.x - 0.12) * w;
        const cy = c.y * h;
        ctx.fillStyle = 'rgba(252, 236, 212, 0.45)';
        ctx.beginPath();
        ctx.ellipse(cx, cy, c.r, c.r * 0.34, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + c.r * 0.52, cy + 6, c.r * 0.65, c.r * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground terrain (muted botanical sage-pine)
      const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      groundGrad.addColorStop(0, '#9EB9A6');
      groundGrad.addColorStop(0.35, '#72947F');
      groundGrad.addColorStop(1, '#3D5A4E');
      ctx.fillStyle = groundGrad;
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Wide perspective highway anchored at bottom viewport edges
      const roadHalfBottom = Math.max(w * 0.56, 460);
      const roadHalfTop = Math.max(w * 0.022, 18);
      ctx.fillStyle = '#253932';
      ctx.beginPath();
      ctx.moveTo(vpX - roadHalfTop, horizonY);
      ctx.lineTo(vpX + roadHalfTop, horizonY);
      ctx.lineTo(vpX + roadHalfBottom, h);
      ctx.lineTo(vpX - roadHalfBottom, h);
      ctx.closePath();
      ctx.fill();

      // Subtle warm sunrise reflection along road center
      const sheen = ctx.createLinearGradient(0, horizonY, 0, h);
      sheen.addColorStop(0, 'rgba(245, 199, 155, 0.28)');
      sheen.addColorStop(0.45, 'rgba(245, 199, 155, 0.06)');
      sheen.addColorStop(1, 'rgba(18, 45, 36, 0.12)');
      ctx.fillStyle = sheen;
      ctx.fill();

      // Crisp outer road edge lines
      ctx.strokeStyle = 'rgba(235, 243, 238, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(vpX - roadHalfTop * 0.92, horizonY);
      ctx.lineTo(vpX - roadHalfBottom * 0.93, h);
      ctx.moveTo(vpX + roadHalfTop * 0.92, horizonY);
      ctx.lineTo(vpX + roadHalfBottom * 0.93, h);
      ctx.stroke();

      // Perspective rushing dashed center markings + passing roadside trees/posts
      const slices = 14;
      for (let i = 0; i < slices; i++) {
        const rawT = (i + zOffset) / slices;
        const p1 = Math.pow(rawT, 2.35);
        const p2 = Math.pow(Math.min(1, rawT + 0.036), 2.35);
        const y1 = horizonY + p1 * (h - horizonY);
        const y2 = horizonY + p2 * (h - horizonY);
        if (y2 <= horizonY + 1) continue;

        const halfW1 = 1 + p1 * 5.5;
        const halfW2 = 1 + p2 * 5.5;
        ctx.fillStyle = 'rgba(252, 228, 190, ' + (0.25 + p1 * 0.65).toFixed(2) + ')';
        ctx.beginPath();
        ctx.moveTo(vpX - halfW1, y1);
        ctx.lineTo(vpX + halfW1, y1);
        ctx.lineTo(vpX + halfW2, y2);
        ctx.lineTo(vpX - halfW2, y2);
        ctx.closePath();
        ctx.fill();

        // Roadside marker posts & calm pine silhouettes
        if (i % 2 === 0 && p1 > 0.03) {
          const edgeOffset = roadHalfTop + p1 * (roadHalfBottom - roadHalfTop);
          const postH = 4 + p1 * 38;
          const postW = 1.5 + p1 * 4;
          ctx.fillStyle = 'rgba(18, 45, 36, ' + (0.35 + p1 * 0.45).toFixed(2) + ')';
          ctx.fillRect(vpX - edgeOffset - postW * 2.5, y1 - postH, postW, postH);
          ctx.fillRect(vpX + edgeOffset + postW * 1.5, y1 - postH, postW, postH);
        }
      }

      if (!reduced && !document.getElementById('auth-screen')?.classList.contains('hidden')) {
        povRafId = requestAnimationFrame(drawFrame);
      }
    }

    povRafId = requestAnimationFrame(drawFrame);
  }

  async function initAuth() {
    populateIndianStates();
    loadSchoolDatalist();
    if (typeof enhanceDateTimePickers === 'function') enhanceDateTimePickers(document.getElementById('auth-screen'));
    try {
      const res = await fetch('/api/auth/session');
      const data = await res.json();
      if (data.authenticated && data.user) {
        applyAuthenticatedUser(data.user);
        return;
      }
    } catch {}
    document.getElementById('auth-screen').classList.remove('hidden');
    initAuthPovCanvas();
  }

  function updateSchoolBrandingUI() {
    const sName = getActiveSchoolName();
    const topEl = document.getElementById('topbar-school-name');
    if (topEl) {
      topEl.textContent = sName;
      topEl.title = sName;
    }
    const sideEl = document.getElementById('sidebar-school-name');
    if (sideEl) sideEl.textContent = sName;
    const sw = document.getElementById('super-school-switcher');
    if (sw) {
      const u = window.__authUser;
      if (u && u.is_super_admin) {
        sw.style.display = 'block';
        fetch('/api/schools').then((r) => r.ok ? r.json() : null).then((data) => {
          if (!data || !Array.isArray(data.schools)) return;
          window.__allSchools = data.schools;
          sw.innerHTML =
            '<option style="color:#14241E;" value="ALL_SCHOOLS"' + (u.school_id === 'ALL_SCHOOLS' ? ' selected' : '') + '>All Driving Schools (Combined)</option>' +
            data.schools.map((s) =>
              '<option style="color:#14241E;" value="' + esc(s.id) + '"' + (s.id === u.school_id ? ' selected' : '') + '>' + esc(s.school_name) + '</option>'
            ).join('');
          if (appState.page === 'dashboard') renderPage();
        }).catch(() => {});
      } else {
        sw.style.display = 'none';
      }
    }
  }

  async function switchSuperAdminSchool(schoolId) {
    if (!schoolId) return;
    try {
      const res = await fetch('/api/auth/switch-school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ school_id: schoolId }),
      });
      const data = await res.json();
      if (!res.ok) return toast(data.error || 'Could not switch school', 'error');
      window.__trackingSession = null;
      applyAuthenticatedUser(data.user);
      toast('Switched workspace to ' + data.user.school_name, 'success');
    } catch {
      toast('Network error switching driving school', 'error');
    }
  }

  function applyAuthenticatedUser(user) {
    stopAuthPovCanvas();
    window.__authUser = user;
    try {
      const saved = localStorage.getItem(getStorageKey());
      if (saved) {
        const parsed = JSON.parse(saved);
        for (const k of SHARED_DATA_KEYS) {
          if (parsed[k] !== undefined) appState[k] = parsed[k];
        }
      } else {
        for (const k of SHARED_DATA_KEYS) {
          appState[k] = JSON.parse(JSON.stringify(DEFAULT_APP_STATE[k]));
        }
      }
    } catch {}
    appState.role = user.role.toUpperCase();
    appState.page = 'dashboard';
    if (appState.upiSettings && (!appState.upiSettings.accountHolder || appState.upiSettings.accountHolder === 'DriveLog')) {
      appState.upiSettings.accountHolder = user.school_name || 'DriveLog';
    }
    if (user.role === 'instructor' && user.linked_entity_id) appState.activeInstructorId = user.linked_entity_id;
    if (user.role === 'learner' && user.linked_entity_id) appState.activeLearnerId = user.linked_entity_id;
    updateSchoolBrandingUI();
    document.getElementById('auth-screen').classList.add('hidden');
    saveState(true);
    renderAll();
    hydrateFromServer();
    if (user.must_change_password) {
      toast('Please update your initial password in Account & Security.', 'error');
    }
  }

  async function submitLogin(ev) {
    ev.preventDefault();
    const errEl = document.getElementById('auth-error');
    errEl.textContent = '';
    const schoolName = (document.getElementById('auth-school')?.value || '').trim();
    const username = document.getElementById('auth-username').value.trim();
    const password = document.getElementById('auth-password').value;
    if (!username || !password) {
      errEl.textContent = 'Please enter your username and password.';
      return;
    }
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schoolName, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Invalid driving school, username, or password';
        return;
      }
      document.getElementById('auth-password').value = '';
      applyAuthenticatedUser(data.user);
      toast('Signed in to ' + (data.user.school_name || 'DriveLog') + ' as ' + data.user.full_name, 'success');
    } catch {
      errEl.textContent = 'Network error while signing in';
    }
  }

  function compressImageDataUrl(dataUrl, maxWidth, quality) {
    return new Promise((resolve) => {
      if (!dataUrl || !dataUrl.startsWith('data:image/') || dataUrl.startsWith('data:image/svg')) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const mw = maxWidth || 1000;
          const scale = img.width > mw ? mw / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) { resolve(dataUrl); return; }
          ctx.drawImage(img, 0, 0, w, h);
          const out = canvas.toDataURL('image/jpeg', quality || 0.78);
          resolve(out && out.length < dataUrl.length ? out : dataUrl);
        } catch {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function readFileInputAsDataUrl(inputId) {
    return new Promise((resolve) => {
      const inp = document.getElementById(inputId);
      const file = inp && inp.files && inp.files[0];
      if (!file) { resolve(null); return; }
      const reader = new FileReader();
      reader.onload = async () => {
        const compressed = await compressImageDataUrl(String(reader.result || ''), 1000, 0.78);
        resolve({ fileName: file.name, dataUrl: compressed, status: 'SUBMITTED' });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }

  async function submitSchoolSignup(ev) {
    ev.preventDefault();
    const errEl = document.getElementById('sc-error');
    errEl.textContent = '';
    const rawPhone = document.getElementById('sc-phone').value.trim().replace(/[\\s-]/g, '');
    if (!/^(\\+91)?[6-9]\\d{9}$/.test(rawPhone)) {
      errEl.textContent = 'Enter a valid 10-digit Indian phone number.';
      return;
    }
    const officeUsername = (document.getElementById('sc-office-user')?.value || '').trim();
    const officePassword = document.getElementById('sc-office-pass')?.value || '';
    if (officeUsername && officePassword.length < 3) {
      errEl.textContent = 'Office password must be at least 3 characters if Office username is set.';
      return;
    }

    const [rtoDoc, ownerIdDoc, addressDoc, gstDoc, rcDoc, logoDoc] = await Promise.all([
      readFileInputAsDataUrl('sc-doc-rto'),
      readFileInputAsDataUrl('sc-doc-owner-id'),
      readFileInputAsDataUrl('sc-doc-address'),
      readFileInputAsDataUrl('sc-doc-gst'),
      readFileInputAsDataUrl('sc-doc-rc'),
      readFileInputAsDataUrl('sc-doc-logo'),
    ]);

    try {
      const res = await fetch('/api/schools/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          school_name: document.getElementById('sc-name').value.trim(),
          owner_name: document.getElementById('sc-owner').value.trim(),
          phone: rawPhone,
          email: document.getElementById('sc-email').value.trim(),
          address: document.getElementById('sc-address').value.trim(),
          city_area: document.getElementById('sc-area').value.trim(),
          district: document.getElementById('sc-district').value.trim(),
          state: document.getElementById('sc-state').value,
          pincode: document.getElementById('sc-pincode').value.trim(),
          rto_registration_no: document.getElementById('sc-rto-no').value.trim(),
          gstin: (document.getElementById('sc-gstin')?.value || '').trim() || null,
          documents: {
            rto_licence_doc: rtoDoc,
            owner_id_proof: ownerIdDoc,
            address_proof: addressDoc,
            gst_doc: gstDoc,
            vehicle_rc_sample: rcDoc,
            school_logo: logoDoc,
          },
          admin_username: document.getElementById('sc-admin-user').value.trim(),
          admin_password: document.getElementById('sc-admin-pass').value,
          office_username: officeUsername || null,
          office_password: officePassword || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Could not register driving school';
        return;
      }
      loadSchoolDatalist();
      applyAuthenticatedUser(data.user);
      toast('Registered ' + data.school.school_name + '! Welcome to your Admin Portal.', 'success');
    } catch {
      errEl.textContent = 'Network error during school registration';
    }
  }

  async function submitLearnerSignup(ev) {
    ev.preventDefault();
    const errEl = document.getElementById('su-error');
    errEl.textContent = '';
    const schoolId = (document.getElementById('su-school-id')?.value || '').trim();
    if (!schoolId) {
      errEl.textContent = 'Please select your Driving School from the list above.';
      return;
    }
    const fullName = document.getElementById('su-name').value.trim();
    const address = document.getElementById('su-address').value.trim();
    const rawPhone = document.getElementById('su-phone').value.trim().replace(/[\\s-]/g, '');
    const email = document.getElementById('su-email').value.trim();
    const username = document.getElementById('su-user').value.trim();
    const password = document.getElementById('su-pass').value;
    const vehicleChoice = document.getElementById('su-vehicle').value;
    const licStatus = document.getElementById('su-lic-status').value;
    const llNumber = (document.getElementById('su-ll-num')?.value || '').trim();
    const llIssueDate = document.getElementById('su-ll-issue')?.value || '';
    const llValidUntil = document.getElementById('su-ll-exp')?.value || '';
    const dlNumber = (document.getElementById('su-dl-num')?.value || '').trim();

    if (!/^(\\+91)?[6-9]\\d{9}$/.test(rawPhone)) {
      errEl.textContent = 'Enter a valid 10-digit Indian mobile number.';
      return;
    }
    if (licStatus === 'HAS_LL' && !llNumber) {
      errEl.textContent = 'Please enter your existing LL Number.';
      return;
    }
    if (licStatus === 'EXPIRED_DL' && !dlNumber) {
      errEl.textContent = 'Please enter your expired DL Number.';
      return;
    }

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, full_name: fullName, phone: rawPhone, email, school_id: schoolId }),
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Could not create account';
        return;
      }

      window.__authUser = data.user;
      try {
        const saved = localStorage.getItem(getStorageKey());
        if (saved) {
          const parsed = JSON.parse(saved);
          for (const k of SHARED_DATA_KEYS) {
            if (parsed[k] !== undefined) appState[k] = parsed[k];
          }
        } else {
          for (const k of SHARED_DATA_KEYS) {
            appState[k] = JSON.parse(JSON.stringify(DEFAULT_APP_STATE[k]));
          }
        }
      } catch {}

      const stuId = data.user.linked_entity_id || ('stu-' + Date.now());
      const docs = [
        { name: 'ID / Address Proof', status: 'PENDING', fileName: '', dataUrl: '', rejectionReason: '' },
        { name: 'Passport-Size Photo', status: 'PENDING', fileName: '', dataUrl: '', rejectionReason: '' },
      ];
      if (licStatus === 'HAS_LL') docs.push({ name: "Existing Learner's Licence (LL)", status: 'PENDING', fileName: '', dataUrl: '', rejectionReason: '' });
      if (licStatus === 'EXPIRED_DL') docs.push({ name: 'Expired Driving Licence (DL)', status: 'PENDING', fileName: '', dataUrl: '', rejectionReason: '' });

      appState.learners.unshift({
        id: stuId,
        fullName,
        phone: rawPhone,
        email,
        address,
        vehicleChoice,
        courseId: (appState.courses.find((c) => c.active) || {}).id || '',
        instructorId: '',
        lessonsTotal: 20,
        lessonsCompleted: 0,
        existingLicenceStatus: licStatus,
        licenceStage: licStatus === 'HAS_LL' ? 'WAITING_LL_PERIOD' : 'LL_APPLICATION',
        llNumber, llIssueDate, llValidUntil, dlNumber,
        mockReadiness: 0,
        skills: { clutch: 0, steering: 0, braking: 0, lane: 0, parking: 0 },
        attendance: [],
        documents: docs,
      });
      pushNotification('ADMIN', 'NORMAL', 'New Learner Sign Up: ' + fullName, 'Uploaded profile awaiting document verification (' + fmtEnum(vehicleChoice) + ').', 'students');
      pushNotification('OFFICE', 'NORMAL', 'New Learner Sign Up: ' + fullName, 'Uploaded profile awaiting document verification (' + fmtEnum(vehicleChoice) + ').', 'students');
      saveState();

      window.__pendingSignupUser = data.user;
      renderPostSignupDocsStep(stuId);
      toast('Account created! Upload your verification documents below.', 'success');
    } catch {
      errEl.textContent = 'Network error during sign up';
    }
  }

  function renderPostSignupDocsStep(learnerId) {
    const stu = getLearner(learnerId);
    if (!stu) return;
    document.getElementById('auth-login-form').style.display = 'none';
    const choiceWrap = document.getElementById('signup-choice-wrap');
    if (choiceWrap) choiceWrap.style.display = 'none';
    document.getElementById('auth-signup-form').style.display = 'none';
    const scForm = document.getElementById('auth-school-signup-form');
    if (scForm) scForm.style.display = 'none';
    document.getElementById('auth-mode-tabs').style.display = 'none';
    const box = document.getElementById('auth-docs-step');
    box.style.display = 'block';
    box.innerHTML = '' +
      '<h2 style="margin:0 0 4px;">Upload Verification Documents</h2>' +
      '<div class="sub" style="margin-bottom:14px;">Upload PDF, JPG, or PNG files. You can also finish uploading later from your Learner Portal.</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">' +
        (stu.documents || []).map((d, idx) =>
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--border);border-radius:8px;gap:8px;">' +
            '<div><strong>' + esc(d.name) + '</strong><div class="sub">' + (d.fileName ? esc(d.fileName) : 'Pending upload') + '</div></div>' +
            (d.dataUrl
              ? '<span class="pill success">✓ Uploaded (Locked)</span>'
              : '<label class="btn btn-sm primary" style="cursor:pointer;">Upload' +
                  '<input type="file" accept="image/png,image/jpeg,application/pdf" style="display:none;" onchange="uploadLearnerDocumentFile(event, \\'' + stu.id + '\\',' + idx + ', true)" />' +
                '</label>') +
          '</div>'
        ).join('') +
      '</div>' +
      '<button type="button" class="btn primary" style="width:100%;height:40px;" onclick="completeSignupToDashboard()">Complete &amp; Go to Dashboard →</button>';
  }

  function completeSignupToDashboard() {
    const user = window.__pendingSignupUser;
    document.getElementById('auth-docs-step').style.display = 'none';
    document.getElementById('auth-mode-tabs').style.display = 'grid';
    switchAuthMode('login');
    if (user) applyAuthenticatedUser(user);
  }

  function uploadLearnerDocumentFile(ev, learnerId, docIdx, isSignupStep) {
    const file = ev.target.files[0];
    if (!file) return;
    const stu = getLearner(learnerId);
    if (!stu || !stu.documents[docIdx]) return;
    const existingDoc = stu.documents[docIdx];
    if (existingDoc.dataUrl || existingDoc.status === 'VERIFIED' || existingDoc.status === 'PENDING_VERIFICATION') {
      toast('Document already uploaded and locked.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const compressed = await compressImageDataUrl(String(reader.result || ''), 1000, 0.78);
      stu.documents[docIdx].fileName = file.name;
      stu.documents[docIdx].dataUrl = compressed;
      stu.documents[docIdx].status = 'PENDING_VERIFICATION';
      stu.documents[docIdx].rejectionReason = '';
      pushNotification('OFFICE', 'NORMAL', 'Document Uploaded: ' + stu.fullName, stu.documents[docIdx].name + ' uploaded for verification.', 'students');
      pushNotification('ADMIN', 'NORMAL', 'Document Uploaded: ' + stu.fullName, stu.documents[docIdx].name + ' uploaded for verification.', 'students');
      saveState();
      toast(stu.documents[docIdx].name + ' uploaded!', 'success');
      if (isSignupStep) renderPostSignupDocsStep(learnerId);
      else renderPage();
    };
    reader.readAsDataURL(file);
  }

  function previewLearnerDoc(learnerId, docIdx) {
    const stu = getLearner(learnerId);
    const d = stu && stu.documents[docIdx];
    if (!d || !d.dataUrl) return;
    const isPdf = d.dataUrl.startsWith('data:application/pdf');
    showDynamicModal('Document Preview — ' + d.name, '' +
      (isPdf
        ? '<iframe src="' + d.dataUrl + '" style="width:100%;height:420px;border:1px solid var(--border);border-radius:8px;"></iframe>'
        : '<div style="text-align:center;"><img src="' + d.dataUrl + '" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--border);" /></div>') +
      '<div style="display:flex;justify-content:flex-end;margin-top:12px;"><button class="btn primary" onclick="closeDynamicModal()">Close</button></div>',
      true
    );
  }

  function verifyLearnerDoc(learnerId, docIdx) {
    const stu = getLearner(learnerId);
    const d = stu && stu.documents[docIdx];
    if (!d) return;
    d.status = 'VERIFIED';
    d.rejectionReason = '';
    pushNotification('LEARNER', 'NORMAL', 'Document Verified: ' + d.name, 'Your ' + d.name + ' has been verified by the school office.', 'documents');
    saveState();
    toast(d.name + ' marked Verified', 'success');
    renderDrawer();
    renderPage();
  }

  function rejectLearnerDoc(learnerId, docIdx) {
    const stu = getLearner(learnerId);
    const d = stu && stu.documents[docIdx];
    if (!d) return;
    const reason = prompt('Reason for rejecting ' + d.name + ':', 'Image blurry or unreadable — please re-upload.');
    if (reason === null) return;
    d.status = 'REJECTED';
    d.rejectionReason = reason;
    pushNotification('LEARNER', 'URGENT', 'Document Rejected: ' + d.name, 'Please re-upload your ' + d.name + ': ' + reason, 'documents');
    saveState();
    toast(d.name + ' rejected & learner notified', 'error');
    renderDrawer();
    renderPage();
  }

  async function logoutUser() {
    cleanupLeafletMap();
    if (typeof stopDeviceGpsWatch === 'function') stopDeviceGpsWatch();
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.__authUser = null;
    window.__trackingSession = null;
    window.__allSchools = [];
    const pwEl = document.getElementById('auth-password');
    if (pwEl) pwEl.value = '';
    const errEl = document.getElementById('auth-error');
    if (errEl) errEl.textContent = '';
    updateSchoolBrandingUI();
    backToHomeView();
    document.getElementById('auth-screen').classList.remove('hidden');
    initAuthPovCanvas();
    toast('Signed out cleanly', 'success');
  }

  async function provisionAccountOnServer(payload, errElId) {
    try {
      const res = await fetch('/api/auth/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (errElId) document.getElementById(errElId).textContent = data.error || 'Failed to provision account';
        else toast(data.error || 'Failed to provision account', 'error');
        return false;
      }
      return true;
    } catch {
      if (errElId) document.getElementById(errElId).textContent = 'Network error provisioning account';
      return false;
    }
  }

  function showCredentialSlip(fullName, roleLabel, username, password, schoolName) {
    const resolvedSchool = schoolName || (getActiveSchoolName() === 'All Driving Schools' ? 'DriveLog Academy' : getActiveSchoolName());
    const slipText =
      resolvedSchool.toUpperCase() + ' — PORTAL LOGIN SLIP\\n' +
      'Driving School: ' + resolvedSchool + '\\n' +
      'Name: ' + fullName + '\\n' +
      'Portal: ' + roleLabel + '\\n' +
      'Username: ' + username + '\\n' +
      'Temporary Password: ' + password + '\\n' +
      'URL: ' + window.location.origin + '\\n' +
      'Note: Please change your password after signing in.';
    showDynamicModal('Physical Credential Slip', '' +
      '<p class="sub">Hand or print these credentials for <strong>' + esc(fullName) + '</strong>. Hashed credentials are saved securely on the server.</p>' +
      '<pre id="cred-slip-pre">' + esc(slipText) + '</pre>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">' +
        '<button class="btn" onclick="navigator.clipboard?.writeText(document.getElementById(\\'cred-slip-pre\\').textContent);toast(\\'Credential slip copied\\', \\'success\\')">📋 Copy Slip</button>' +
        '<button class="btn" onclick="window.print()">🖨 Print Slip</button>' +
        '<button class="btn primary" onclick="closeDynamicModal()">Done</button>' +
      '</div>'
    );
  }

  function openResetPasswordModal(entityId, fullName, entityRole) {
    const roleVal = entityRole || (String(entityId || '').startsWith('inst-') ? 'instructor' : 'learner');
    showDynamicModal('Reset Account Password — ' + fullName, '' +
      '<form onsubmit="submitResetPassword(event, \\'' + entityId + '\\', \\'' + esc(fullName) + '\\', \\'' + roleVal + '\\')">' +
        '<div class="form-group"><label>New Temporary Password *</label><input class="text-input" id="rst-pass" required minlength="3" value="Drive@2026" /></div>' +
        '<div id="rst-err" class="form-error"></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Reset Password</button></div>' +
      '</form>'
    );
  }
  async function submitResetPassword(ev, entityId, fullName, entityRole) {
    ev.preventDefault();
    const errEl = document.getElementById('rst-err');
    if (errEl) errEl.textContent = '';
    const newPassword = document.getElementById('rst-pass').value;
    const role = entityRole || (String(entityId || '').startsWith('inst-') ? 'instructor' : 'learner');
    const entity = role === 'instructor'
      ? (appState.instructors || []).find((x) => x.id === entityId)
      : (appState.learners || []).find((x) => x.id === entityId);
    const schoolId = (entity && entity._schoolId) || (window.__authUser && window.__authUser.school_id) || undefined;
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          linked_entity_id: entityId,
          newPassword,
          role,
          full_name: (entity && entity.fullName) || fullName,
          phone: (entity && entity.phone) || undefined,
          email: (entity && entity.email) || undefined,
          school_id: schoolId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (errEl) errEl.textContent = data.error || 'Reset failed';
        return;
      }
      closeDynamicModal();
      toast('Password reset for ' + fullName, 'success');
      showCredentialSlip(fullName, fmtEnum(data.user.role), data.user.username, newPassword, data.user.school_name);
    } catch {
      if (errEl) errEl.textContent = 'Network error resetting password';
    }
  }

  function confirmDeleteLearner(learnerId, fullName) {
    showDynamicModal('Delete Learner — ' + fullName, '' +
      '<p class="sub">Are you sure you want to permanently delete <strong>' + esc(fullName) + '</strong>, their login account, bookings, invoices, and test records?</p>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">' +
        '<button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button>' +
        '<button type="button" class="btn danger" onclick="deleteLearner(\\'' + learnerId + '\\', \\'' + esc(fullName) + '\\')">🗑 Delete Learner</button>' +
      '</div>'
    );
  }
  async function deleteLearner(learnerId, fullName) {
    const entity = (appState.learners || []).find((x) => x.id === learnerId);
    const schoolId = (entity && entity._schoolId) || (window.__authUser && window.__authUser.school_id) || undefined;
    try {
      await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linked_entity_id: learnerId, school_id: schoolId }),
      });
    } catch {}
    appState.learners = (appState.learners || []).filter((l) => l.id !== learnerId);
    appState.bookings = (appState.bookings || []).filter((b) => b.learnerId !== learnerId);
    appState.invoices = (appState.invoices || []).filter((inv) => inv.learnerId !== learnerId);
    appState.officialTests = (appState.officialTests || []).filter((t) => t.learnerId !== learnerId);
    appState.mockAttempts = (appState.mockAttempts || []).filter((m) => m.learnerId !== learnerId);
    if (appState.activeLearnerId === learnerId) appState.activeLearnerId = '';
    closeDynamicModal();
    closeDrawer();
    saveState();
    renderAll();
    toast('Deleted learner ' + fullName, 'success');
  }

  function confirmDeleteAllLearners() {
    const count = (appState.learners || []).length;
    showDynamicModal('Delete All Learners (' + count + ')', '' +
      '<p class="sub">Are you sure you want to permanently delete all <strong>' + count + '</strong> learner(s) and their login accounts in the current workspace?</p>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">' +
        '<button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button>' +
        '<button type="button" class="btn danger" onclick="deleteAllLearners()">🗑 Delete All Learners</button>' +
      '</div>'
    );
  }
  async function deleteAllLearners() {
    const learnerIds = new Set((appState.learners || []).map((l) => l.id));
    try {
      await fetch('/api/auth/delete-all-learners', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
    } catch {}
    appState.learners = [];
    appState.bookings = (appState.bookings || []).filter((b) => !learnerIds.has(b.learnerId));
    appState.invoices = (appState.invoices || []).filter((inv) => !learnerIds.has(inv.learnerId));
    appState.officialTests = (appState.officialTests || []).filter((t) => !learnerIds.has(t.learnerId));
    appState.mockAttempts = (appState.mockAttempts || []).filter((m) => !learnerIds.has(m.learnerId));
    appState.activeLearnerId = '';
    closeDynamicModal();
    closeDrawer();
    saveState();
    renderAll();
    toast('Deleted all learners', 'success');
  }

  function confirmDeleteInstructor(instructorId, fullName) {
    showDynamicModal('Delete Instructor — ' + fullName, '' +
      '<p class="sub">Are you sure you want to permanently delete instructor <strong>' + esc(fullName) + '</strong> and their login account? Assigned learners and bookings will be unassigned.</p>' +
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;">' +
        '<button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button>' +
        '<button type="button" class="btn danger" onclick="deleteInstructor(\\'' + instructorId + '\\', \\'' + esc(fullName) + '\\')">🗑 Delete Instructor</button>' +
      '</div>'
    );
  }
  async function deleteInstructor(instructorId, fullName) {
    const entity = (appState.instructors || []).find((x) => x.id === instructorId);
    const schoolId = (entity && entity._schoolId) || (window.__authUser && window.__authUser.school_id) || undefined;
    try {
      await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ linked_entity_id: instructorId, school_id: schoolId }),
      });
    } catch {}
    appState.instructors = (appState.instructors || []).filter((i) => i.id !== instructorId);
    (appState.learners || []).forEach((l) => { if (l.instructorId === instructorId) l.instructorId = ''; });
    (appState.bookings || []).forEach((b) => { if (b.instructorId === instructorId) b.instructorId = ''; });
    (appState.vehicles || []).forEach((v) => { if (v.assignedInstructorId === instructorId) v.assignedInstructorId = ''; });
    if (appState.activeInstructorId === instructorId) appState.activeInstructorId = '';
    closeDynamicModal();
    closeDrawer();
    saveState();
    renderAll();
    toast('Deleted instructor ' + fullName, 'success');
  }

  async function submitSelfCredentialChange(ev) {
    ev.preventDefault();
    const errEl = document.getElementById('sec-err');
    errEl.textContent = '';
    const newUsername = document.getElementById('sec-new-user').value.trim();
    const currentPassword = document.getElementById('sec-cur-pass').value;
    const newPassword = document.getElementById('sec-new-pass').value;
    const res = await fetch('/api/auth/change-credentials', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newUsername, currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || 'Failed to update credentials';
      return;
    }
    window.__authUser = data.user;
    toast('Username & password updated securely!', 'success');
    renderPage();
  }

  function openAiCoach() {
    const panel = document.getElementById('ai-chat-panel');
    panel.classList.add('open');
    renderAiMessages();
    setTimeout(() => document.getElementById('ai-chat-input')?.focus(), 50);
  }
  function toggleAiCoach() {
    const panel = document.getElementById('ai-chat-panel');
    if (panel.classList.contains('open')) panel.classList.remove('open');
    else openAiCoach();
  }
  function renderAiMessages() {
    const body = document.getElementById('ai-chat-body');
    if (!body) return;
    body.innerHTML = (appState.aiCoachMessages || []).map((m) =>
      '<div class="ai-msg ' + (m.role === 'user' ? 'user' : 'assistant') + '">' + esc(m.text) + '</div>'
    ).join('') + (appState.aiCoachLoading ? '<div class="ai-msg assistant">' + renderDriveFlowCarLoader({ size: 'sm', surface: 'white', label: 'Coach is thinking…' }) + '</div>' : '');
    body.scrollTop = body.scrollHeight;
  }
  async function sendAiCoachPrompt(presetText) {
    const inp = document.getElementById('ai-chat-input');
    const text = (presetText || (inp ? inp.value : '')).trim();
    if (!text || appState.aiCoachLoading) return;
    if (inp && !presetText) inp.value = '';
    appState.aiCoachMessages.push({ role: 'user', text });
    appState.aiCoachLoading = true;
    saveState();
    renderAiMessages();
    const stu = getLearner(appState.activeLearnerId);
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: appState.aiCoachMessages.slice(0, -1),
          learnerContext: stu ? (stu.fullName + ', Licence Stage: ' + fmtEnum(stu.licenceStage) + ', Lessons: ' + stu.lessonsCompleted + '/' + stu.lessonsTotal) : '',
        }),
      });
      const data = await res.json();
      appState.aiCoachMessages.push({ role: 'assistant', text: data.reply || data.error || 'Could not reach AI coach right now.' });
    } catch {
      appState.aiCoachMessages.push({ role: 'assistant', text: 'Connection issue. Tip: Always use Mirror → Signal → Maneuver before every turn!' });
    } finally {
      appState.aiCoachLoading = false;
      saveState();
      renderAiMessages();
    }
  }

  // ==================== OFFICE SALARY EDIT, LEAVE, CANCEL, SOS & LEAFLET GPS ====================
  function openEditInstructorPayoutModal(instructorId) {
    const inst = getInstructor(instructorId);
    if (!inst) return;
    showDynamicModal('Edit Salary / Payout — ' + inst.fullName, '' +
      '<form onsubmit="submitInstructorPayout(event, \\'' + inst.id + '\\')">' +
        '<div class="form-group"><label>Payout Type</label><select class="select-input" id="ep-type">' +
          ['PER_LESSON', 'MONTHLY_FIXED', 'HYBRID'].map((t) => '<option value="' + t + '" ' + (inst.payoutType === t ? 'selected' : '') + '>' + fmtEnum(t) + '</option>').join('') +
        '</select></div>' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>Base Monthly Amount (₹)</label><input class="text-input" id="ep-base" type="number" value="' + (inst.baseSalary || 0) + '" /></div>' +
          '<div class="form-group"><label>Per-Lesson Rate (₹)</label><input class="text-input" id="ep-rate" type="number" value="' + (inst.payoutRate || 350) + '" required /></div>' +
        '</div>' +
        '<div class="form-group"><label>Effective Notes</label><input class="text-input" id="ep-notes" value="' + esc(inst.payoutNotes || '') + '" placeholder="e.g. Effective Dec 2026" /></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Save Salary / Payout</button></div>' +
      '</form>'
    );
  }
  function submitInstructorPayout(ev, instructorId) {
    ev.preventDefault();
    const inst = getInstructor(instructorId);
    if (!inst) return;
    inst.payoutType = document.getElementById('ep-type').value;
    inst.baseSalary = Number(document.getElementById('ep-base').value || 0);
    inst.payoutRate = Number(document.getElementById('ep-rate').value || 0);
    inst.payoutNotes = document.getElementById('ep-notes').value.trim();
    inst.payoutUpdatedAt = new Date().toISOString();
    inst.payoutUpdatedBy = (window.__authUser && window.__authUser.full_name) || fmtEnum(appState.role);
    saveState();
    closeDynamicModal();
    toast('Salary / payout updated for ' + inst.fullName, 'success');
    renderPage();
  }

  function openInstructorLeaveModal() {
    const todayIst = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    showDynamicModal('Request Leave / Mark Absent', '' +
      '<form onsubmit="submitInstructorLeave(event)">' +
        '<div class="form-grid">' +
          '<div class="form-group"><label>From Date (IST) *</label><input class="text-input" id="lv-start" type="date" required value="' + todayIst + '" /></div>' +
          '<div class="form-group"><label>To Date (IST)</label><input class="text-input" id="lv-end" type="date" value="' + todayIst + '" /></div>' +
        '</div>' +
        '<div class="form-group"><label>Reason *</label><select class="select-input" id="lv-reason">' +
          ['SICK_LEAVE', 'PERSONAL', 'EMERGENCY', 'VEHICLE_ISSUE'].map((r) => '<option value="' + r + '">' + fmtEnum(r) + '</option>').join('') +
        '</select></div>' +
        '<div class="form-group"><label>Additional Notes</label><textarea class="textarea-input" id="lv-notes" placeholder="Optional details for Office / Admin..."></textarea></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn primary">Confirm Leave / Absent</button></div>' +
      '</form>'
    );
  }
  function submitInstructorLeave(ev) {
    ev.preventDefault();
    const instId = appState.activeInstructorId || 'inst-self';
    const inst = getInstructor(instId);
    const instName = inst ? inst.fullName : ((window.__authUser && window.__authUser.full_name) || 'Instructor');
    const startDate = document.getElementById('lv-start').value;
    const endDate = document.getElementById('lv-end').value || startDate;
    const reason = document.getElementById('lv-reason').value;
    if (inst) inst.status = 'ON_LEAVE';
    appState.leaves.unshift({ id: 'lv-' + Date.now(), instructorId: instId, startDate, endDate, reason, notes: document.getElementById('lv-notes').value.trim(), createdAt: new Date().toISOString() });
    let flagged = 0;
    appState.bookings.forEach((b) => {
      const bIst = new Date(new Date(b.startAtUtc).getTime() + 330 * 60000).toISOString().slice(0, 10);
      if (b.instructorId === instId && b.status === 'CONFIRMED' && bIst >= startDate && bIst <= endDate) {
        b.status = 'DISRUPTED';
        b.notes = 'Instructor marked On Leave (' + fmtEnum(reason) + ') — reassign needed';
        flagged += 1;
      }
    });
    const msg = instName + ' marked On Leave (' + startDate + ' to ' + endDate + ', ' + fmtEnum(reason) + '). ' + flagged + ' lesson(s) flagged.';
    pushNotification('ADMIN', 'URGENT', 'Instructor Leave Alert: ' + instName, msg, 'scheduling');
    pushNotification('OFFICE', 'URGENT', 'Instructor Leave Alert: ' + instName, msg, 'scheduling');
    saveState();
    closeDynamicModal();
    toast('Leave recorded & Admin/Office notified', 'success');
    renderPage();
  }

  function openCancelBookingModal(bookingId) {
    showDynamicModal('Cancel Upcoming Booking', '' +
      '<form onsubmit="submitCancelBooking(event, \\'' + bookingId + '\\')">' +
        '<div class="alert-box warning" style="margin-bottom:12px;">Cancellations free up your instructor and vehicle slot immediately. Late cancellations within 2 hours of start time may be logged by the school.</div>' +
        '<div class="form-group"><label>Cancellation Reason (Optional)</label><input class="text-input" id="cb-reason" placeholder="e.g. Exam clash, unwell..." /></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Keep Booking</button><button type="submit" class="btn danger">Confirm Cancel Booking</button></div>' +
      '</form>'
    );
  }
  function submitCancelBooking(ev, bookingId) {
    ev.preventDefault();
    const b = appState.bookings.find((x) => x.id === bookingId);
    if (!b) return;
    const reason = (document.getElementById('cb-reason').value || '').trim();
    b.status = 'CANCELLED';
    if (reason) b.notes = 'Cancelled by learner: ' + reason;
    const l = getLearner(b.learnerId);
    const lName = l ? l.fullName : 'Learner';
    pushNotification('INSTRUCTOR', 'NORMAL', 'Lesson Cancelled by ' + lName, 'Slot on ' + fmtIST(b.startAtUtc) + ' has been freed.', 'scheduling');
    pushNotification('OFFICE', 'NORMAL', 'Booking Cancelled: ' + lName, 'Slot on ' + fmtIST(b.startAtUtc) + ' cancelled.' + (reason ? ' Reason: ' + reason : ''), 'scheduling');
    saveState();
    closeDynamicModal();
    toast('Booking cancelled & Instructor/Office notified', 'success');
    renderPage();
  }

  function openSosModal() {
    showDynamicModal('🚨 Confirm Emergency SOS Alert', '' +
      '<form onsubmit="submitSosAlert(event)">' +
        '<div class="alert-box danger" style="margin-bottom:12px;">This will immediately send an <strong>URGENT SOS Alert</strong> with your current IST timestamp and GPS location to Admin and Office portals.</div>' +
        '<div class="form-group"><label>Emergency Type *</label><select class="select-input" id="sos-type">' +
          ['MEDICAL', 'ACCIDENT', 'VEHICLE_BREAKDOWN', 'SAFETY_THREAT', 'OTHER'].map((t) => '<option value="' + t + '">' + fmtEnum(t) + '</option>').join('') +
        '</select></div>' +
        '<div class="form-group"><label>Details / Location Landmark (Optional)</label><textarea class="textarea-input" id="sos-note" placeholder="Describe what happened..."></textarea></div>' +
        '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;"><button type="button" class="btn" onclick="closeDynamicModal()">Cancel</button><button type="submit" class="btn danger">🚨 TRIGGER SOS ALERT</button></div>' +
      '</form>'
    );
  }
  async function submitSosAlert(ev) {
    ev.preventDefault();
    const type = document.getElementById('sos-type').value;
    const note = document.getElementById('sos-note').value.trim();
    const gps = appState.gpsTracking;
    let lat = gps ? gps.liveLat : 12.9716;
    let lng = gps ? gps.liveLng : 77.5946;
    if (navigator.geolocation) {
      await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => { lat = pos.coords.latitude; lng = pos.coords.longitude; resolve(); },
          () => resolve(),
          { timeout: 1500 },
        );
      });
    }
    const u = window.__authUser || {};
    const alertObj = {
      id: 'sos-' + Date.now(),
      triggeredBy: u.full_name || fmtEnum(appState.role),
      role: appState.role,
      type,
      note,
      lat,
      lng,
      resolved: false,
      createdAt: new Date().toISOString(),
    };
    appState.sosAlerts.unshift(alertObj);
    await fetch('/api/sos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(alertObj) }).catch(() => {});
    const bodyText = alertObj.triggeredBy + ' (' + fmtEnum(appState.role) + ') triggered ' + fmtEnum(type) + ' at ' + fmtIST(alertObj.createdAt) + ' (GPS: ' + lat.toFixed(4) + ', ' + lng.toFixed(4) + ').';
    pushNotification('ADMIN', 'URGENT', '🚨 SOS EMERGENCY: ' + alertObj.triggeredBy, bodyText, 'dashboard');
    pushNotification('OFFICE', 'URGENT', '🚨 SOS EMERGENCY: ' + alertObj.triggeredBy, bodyText, 'dashboard');
    saveState();
    closeDynamicModal();
    toast('SOS Emergency Alert sent to Admin & Office!', 'error');
    renderPage();
  }
  function resolveSosAlert(id) {
    const s = (appState.sosAlerts || []).find((x) => x.id === id);
    if (s) { s.resolved = true; saveState(); toast('SOS alert marked resolved', 'success'); renderPage(); }
  }

  let leafletMapInstance = null;
  let leafletVehicleMarker = null;
  let leafletPickupMarker = null;
  let leafletDropMarker = null;
  let leafletUserMarker = null;
  let leafletRouteLayers = [];
  let leafletRerouteLine = null;
  let gpsPollTimer = null;
  let gpsWatchId = null;
  let lastGpsSentAt = 0;
  let mapPinMode = null;
  let geocodeTimer = null;
  let routeRequestVersion = 0;
  let routeAbortCtrl = null;

  window.__trackingUi = window.__trackingUi || {
    preference: 'FASTEST',
    routeLoading: false,
    routeError: '',
    mapExpanded: false,
    gpsError: '',
    showHistory: false,
    suggestionsPickup: [],
    suggestionsDropoff: [],
  };

  function makePinIcon(color, label) {
    if (typeof L === 'undefined') return undefined;
    return L.divIcon({
      className: 'df-map-pin',
      html: '<div style="width:26px;height:26px;border-radius:999px;background:' + color + ';color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">' + label + '</div>',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
  }

  function makeVehicleIcon(heading) {
    if (typeof L === 'undefined') return undefined;
    const rot = Number.isFinite(Number(heading)) ? Number(heading) : 0;
    return L.divIcon({
      className: 'df-vehicle-pin',
      html: '<div style="width:30px;height:30px;border-radius:999px;background:#2563EB;color:#fff;border:3px solid #fff;box-shadow:0 2px 10px rgba(37,99,235,0.5);display:flex;align-items:center;justify-content:center;transform:rotate(' + rot + 'deg);font-size:13px;">▲</div>',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
  }

  function setMapPinMode(mode) {
    mapPinMode = mode;
    const hint = document.getElementById('gps-pin-hint');
    if (hint) hint.textContent = mode === 'pickup'
      ? 'Click anywhere on the map below to set the Pickup Point (green marker).'
      : 'Click anywhere on the map below to set the Drop-off Point (red marker).';
  }

  async function loadTrackingSession(autoRouteIfMissing) {
    try {
      const res = await fetch('/api/tracking/session');
      if (!res.ok) return;
      const sess = await res.json();
      window.__trackingSession = sess;
      if (autoRouteIfMissing && !sess.routeSnapshot && sess.pickup && sess.dropoff) {
        await recalculateTrackingRoute(true);
      } else if (appState.page === 'tracking') {
        renderTrackingMapOverlays();
      }
    } catch {}
  }

  function debouncedGeocode(kind, query) {
    if (geocodeTimer) clearTimeout(geocodeTimer);
    const boxId = kind === 'pickup' ? 'trk-pickup-suggest' : 'trk-dropoff-suggest';
    const box = document.getElementById(boxId);
    if (!query || query.trim().length < 2) {
      if (box) box.style.display = 'none';
      return;
    }
    geocodeTimer = setTimeout(async () => {
      try {
        const res = await fetch('/api/tracking/geocode?q=' + encodeURIComponent(query.trim()));
        if (!res.ok) return;
        const data = await res.json();
        const items = data.results || [];
        if (kind === 'pickup') window.__trackingUi.suggestionsPickup = items;
        else window.__trackingUi.suggestionsDropoff = items;
        if (!box) return;
        if (!items.length) {
          box.innerHTML = '<div class="trk-suggest-item" style="color:var(--text-muted);">No matching addresses found</div>';
        } else {
          box.innerHTML = items.map((it, idx) =>
            '<div class="trk-suggest-item" onclick="selectGeocodedLocation(\\'' + kind + '\\',' + idx + ')">' + esc(it.formattedAddress) + '</div>'
          ).join('');
        }
        box.style.display = 'block';
      } catch {}
    }, 350);
  }

  async function selectGeocodedLocation(kind, idx) {
    const items = kind === 'pickup' ? window.__trackingUi.suggestionsPickup : window.__trackingUi.suggestionsDropoff;
    const item = items && items[idx];
    const box = document.getElementById(kind === 'pickup' ? 'trk-pickup-suggest' : 'trk-dropoff-suggest');
    if (box) box.style.display = 'none';
    if (!item) return;
    await applyConfirmedLocation(kind, item);
  }

  async function applyConfirmedLocation(kind, loc) {
    const trk = window.__trackingSession || {};
    const nextPickup = kind === 'pickup' ? loc : trk.pickup;
    const nextDropoff = kind === 'dropoff' ? loc : trk.dropoff;
    const routeSnap = await fetchRouteSnapshot(nextPickup, nextDropoff);
    const body = kind === 'pickup' ? { pickup: loc } : { dropoff: loc };
    if (routeSnap) body.routeSnapshot = routeSnap;
    try {
      const res = await fetch('/api/tracking/session/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return toast(err.error || 'Failed to save location', 'error');
      }
      window.__trackingSession = await res.json();
      toast((kind === 'pickup' ? 'Pickup' : 'Drop-off') + ' updated & route recalculated', 'success');
      if (appState.page === 'tracking') renderPage();
    } catch {
      toast('Network error saving location', 'error');
    }
  }

  async function useMyLocationForPin(kind) {
    if (!navigator.geolocation) return toast('Browser geolocation unavailable', 'error');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let loc = { formattedAddress: lat.toFixed(5) + ', ' + lng.toFixed(5), lat, lng, placeId: '' };
        try {
          const rev = await fetch('/api/tracking/reverse?lat=' + lat + '&lng=' + lng);
          if (rev.ok) {
            const d = await rev.json();
            if (d.location) loc = d.location;
          }
        } catch {}
        await applyConfirmedLocation(kind, loc);
      },
      () => {
        window.__trackingUi.gpsError = 'Location permission denied. Allow browser location access or pick a point on the map.';
        renderPage();
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function fetchRouteSnapshot(pickup, dropoff) {
    if (!pickup || !dropoff) return null;
    const reqId = ++routeRequestVersion;
    if (routeAbortCtrl) routeAbortCtrl.abort();
    routeAbortCtrl = new AbortController();
    window.__trackingUi.routeLoading = true;
    window.__trackingUi.routeError = '';
    try {
      const res = await fetch('/api/tracking/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: routeAbortCtrl.signal,
        body: JSON.stringify({
          originLat: pickup.lat,
          originLng: pickup.lng,
          destLat: dropoff.lat,
          destLng: dropoff.lng,
          preference: window.__trackingUi.preference || 'FASTEST',
        }),
      });
      if (reqId !== routeRequestVersion) return null;
      const data = await res.json();
      window.__trackingUi.routeLoading = false;
      if (!res.ok) {
        window.__trackingUi.routeError = data.error || 'Routing provider unavailable';
        return null;
      }
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') return null;
      window.__trackingUi.routeLoading = false;
      window.__trackingUi.routeError = 'Routing provider unreachable';
      return null;
    }
  }

  async function recalculateTrackingRoute(silent) {
    const trk = window.__trackingSession;
    if (!trk || !trk.pickup || !trk.dropoff) return;
    if (!silent) renderPage();
    const snap = await fetchRouteSnapshot(trk.pickup, trk.dropoff);
    if (snap) {
      const res = await fetch('/api/tracking/session/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routeSnapshot: snap }),
      });
      if (res.ok) window.__trackingSession = await res.json();
    }
    if (appState.page === 'tracking') renderPage();
  }

  function changeRoutePreference(pref) {
    window.__trackingUi.preference = pref;
    recalculateTrackingRoute(false);
  }

  async function selectTrackingRoute(idx) {
    const trk = window.__trackingSession;
    if (!trk || !trk.routeSnapshot) return;
    trk.routeSnapshot.selectedIndex = idx;
    const res = await fetch('/api/tracking/session/locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ routeSnapshot: trk.routeSnapshot }),
    });
    if (res.ok) window.__trackingSession = await res.json();
    renderPage();
  }

  function startDeviceGpsWatch() {
    if (!navigator.geolocation) {
      window.__trackingUi.gpsError = 'Device GPS / browser geolocation is not supported on this browser.';
      renderPage();
      return;
    }
    if (gpsWatchId !== null) return;
    window.__trackingUi.gpsError = '';
    gpsWatchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        if (now - lastGpsSentAt < 3000) return;
        lastGpsSentAt = now;
        try {
          const res = await fetch('/api/tracking/session/location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
              speed: pos.coords.speed,
              heading: pos.coords.heading,
              timestamp: new Date(pos.timestamp || now).toISOString(),
              sourceDevice: 'browser-watchPosition',
            }),
          });
          if (res.ok) {
            window.__trackingSession = await res.json();
            if (appState.page === 'tracking') renderTrackingMapOverlays();
          }
        } catch {}
      },
      (err) => {
        window.__trackingUi.gpsError = err.code === 1
          ? 'GPS permission denied by user. Grant location permission to transmit live vehicle coordinates.'
          : 'GPS signal unavailable (' + err.message + ').';
        stopDeviceGpsWatch();
        renderPage();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );
  }

  function stopDeviceGpsWatch() {
    if (gpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(gpsWatchId);
      gpsWatchId = null;
    }
  }

  async function startRealTrackingTrip() {
    const trk = window.__trackingSession || {};
    const res = await fetch('/api/tracking/session/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        assignedInstructorName: (window.__authUser && window.__authUser.full_name) || 'Instructor',
        vehicleReg: (appState.vehicles[0] && appState.vehicles[0].registrationNumber) || trk.vehicleReg || 'Training Vehicle',
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Could not start tracking', 'error');
    window.__trackingSession = data;
    startDeviceGpsWatch();
    toast('Live tracking started — capturing device GPS', 'success');
    renderPage();
  }

  async function confirmTripPickup() {
    const trk = window.__trackingSession || {};
    const res = await fetch('/api/tracking/session/confirm-pickup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: trk.latestLocation ? trk.latestLocation.lat : trk.pickup.lat,
        lng: trk.latestLocation ? trk.latestLocation.lng : trk.pickup.lng,
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Could not confirm pickup', 'error');
    window.__trackingSession = data;
    toast('Pickup confirmed', 'success');
    renderPage();
  }

  async function confirmTripDropoff() {
    const trk = window.__trackingSession || {};
    const res = await fetch('/api/tracking/session/confirm-dropoff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lat: trk.latestLocation ? trk.latestLocation.lat : trk.dropoff.lat,
        lng: trk.latestLocation ? trk.latestLocation.lng : trk.dropoff.lng,
      }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Could not confirm drop-off', 'error');
    window.__trackingSession = data;
    stopDeviceGpsWatch();
    toast('Drop-off confirmed & tracking stopped', 'success');
    renderPage();
  }

  async function stopRealTrackingTrip() {
    const res = await fetch('/api/tracking/session/stop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'CANCELLED' }),
    });
    const data = await res.json();
    if (!res.ok) return toast(data.error || 'Could not stop tracking', 'error');
    window.__trackingSession = data;
    stopDeviceGpsWatch();
    toast('Tracking stopped', 'success');
    renderPage();
  }

  function renderTrackingMapOverlays() {
    if (!leafletMapInstance || typeof L === 'undefined') return;
    const trk = window.__trackingSession;
    if (!trk) return;

    if (leafletPickupMarker) leafletMapInstance.removeLayer(leafletPickupMarker);
    if (leafletDropMarker) leafletMapInstance.removeLayer(leafletDropMarker);
    if (leafletVehicleMarker) leafletMapInstance.removeLayer(leafletVehicleMarker);
    if (leafletRerouteLine) leafletMapInstance.removeLayer(leafletRerouteLine);
    leafletRouteLayers.forEach((lyr) => leafletMapInstance.removeLayer(lyr));
    leafletRouteLayers = [];

    if (trk.pickup) {
      leafletPickupMarker = L.marker([trk.pickup.lat, trk.pickup.lng], { icon: makePinIcon('#16A34A', 'P') })
        .addTo(leafletMapInstance)
        .bindPopup('<b>Pickup</b><br/>' + esc(trk.pickup.formattedAddress));
    }
    if (trk.dropoff) {
      leafletDropMarker = L.marker([trk.dropoff.lat, trk.dropoff.lng], { icon: makePinIcon('#DC2626', 'D') })
        .addTo(leafletMapInstance)
        .bindPopup('<b>Drop-off</b><br/>' + esc(trk.dropoff.formattedAddress));
    }

    const snap = trk.routeSnapshot;
    const selIdx = snap ? (snap.selectedIndex || 0) : 0;
    if (snap && Array.isArray(snap.routes)) {
      snap.routes.forEach((rt, idx) => {
        if (!rt.geometry || !Array.isArray(rt.geometry.coordinates)) return;
        const latlngs = rt.geometry.coordinates.map(([ln, la]) => [la, ln]);
        const isSel = idx === selIdx;
        const line = L.polyline(latlngs, {
          color: isSel ? '#2563EB' : '#94A3B8',
          weight: isSel ? 5 : 4,
          opacity: isSel ? 0.9 : 0.65,
          dashArray: isSel ? null : '6, 6',
        }).addTo(leafletMapInstance);
        line.on('click', () => selectTrackingRoute(idx));
        leafletRouteLayers.push(line);
      });
    }

    if (trk.rerouteSnapshot && trk.rerouteSnapshot.routes && trk.rerouteSnapshot.routes[0]) {
      const rr = trk.rerouteSnapshot.routes[0];
      if (rr.geometry && Array.isArray(rr.geometry.coordinates)) {
        leafletRerouteLine = L.polyline(
          rr.geometry.coordinates.map(([ln, la]) => [la, ln]),
          { color: '#D97706', weight: 5, dashArray: '8, 6' }
        ).addTo(leafletMapInstance);
      }
    }

    if (trk.latestLocation) {
      leafletVehicleMarker = L.marker([trk.latestLocation.lat, trk.latestLocation.lng], { icon: makeVehicleIcon(trk.latestLocation.heading) })
        .addTo(leafletMapInstance)
        .bindPopup('<b>Vehicle (' + esc(trk.signalState) + ')</b><br/>Updated: ' + fmtIST(trk.latestLocation.timestamp));
    }
  }

  function fitTrackingMapToRoute() {
    if (!leafletMapInstance || typeof L === 'undefined') return;
    const trk = window.__trackingSession;
    if (!trk) return;
    const pts = [];
    if (trk.pickup) pts.push([trk.pickup.lat, trk.pickup.lng]);
    if (trk.dropoff) pts.push([trk.dropoff.lat, trk.dropoff.lng]);
    if (trk.latestLocation) pts.push([trk.latestLocation.lat, trk.latestLocation.lng]);
    if (pts.length >= 2) leafletMapInstance.fitBounds(L.latLngBounds(pts), { padding: [40, 40] });
  }

  function recenterVehicleOnMap() {
    if (!leafletMapInstance || !window.__trackingSession) return;
    const trk = window.__trackingSession;
    const target = trk.latestLocation || trk.pickup;
    if (target) leafletMapInstance.setView([target.lat, target.lng], 15);
  }

  function toggleTrackingMapExpand() {
    window.__trackingUi.mapExpanded = !window.__trackingUi.mapExpanded;
    renderPage();
  }

  function toggleTrackingHistory() {
    window.__trackingUi.showHistory = !window.__trackingUi.showHistory;
    renderPage();
  }

  function initLeafletMap() {
    const el = document.getElementById('leaflet-map');
    if (!el || typeof L === 'undefined') return;
    if (leafletMapInstance) { leafletMapInstance.remove(); leafletMapInstance = null; }

    const trk = window.__trackingSession;
    const center = trk && trk.latestLocation
      ? [trk.latestLocation.lat, trk.latestLocation.lng]
      : trk && trk.pickup
      ? [trk.pickup.lat, trk.pickup.lng]
      : [appState.gpsTracking.pickupLat, appState.gpsTracking.pickupLng];

    leafletMapInstance = L.map('leaflet-map').setView(center, 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(leafletMapInstance);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        if (!leafletMapInstance) return;
        if (leafletUserMarker) leafletMapInstance.removeLayer(leafletUserMarker);
        leafletUserMarker = L.circleMarker([pos.coords.latitude, pos.coords.longitude], {
          radius: 7, color: '#FFFFFF', weight: 2, fillColor: '#0284C7', fillOpacity: 0.9,
        }).addTo(leafletMapInstance).bindPopup('Your Current Location');
      }, () => {});
    }

    leafletMapInstance.on('click', async (ev) => {
      if (!mapPinMode) return;
      const mode = mapPinMode;
      mapPinMode = null;
      const lat = ev.latlng.lat;
      const lng = ev.latlng.lng;
      let loc = { formattedAddress: lat.toFixed(5) + ', ' + lng.toFixed(5), lat, lng, placeId: '' };
      try {
        const rev = await fetch('/api/tracking/reverse?lat=' + lat + '&lng=' + lng);
        if (rev.ok) {
          const d = await rev.json();
          if (d.location) loc = d.location;
        }
      } catch {}
      await applyConfirmedLocation(mode, loc);
    });

    if (!trk) {
      loadTrackingSession(true);
    } else {
      renderTrackingMapOverlays();
      fitTrackingMapToRoute();
    }

    if (!gpsPollTimer) {
      gpsPollTimer = setInterval(async () => {
        if (appState.page !== 'tracking') return;
        try {
          const res = await fetch('/api/tracking/session');
          if (!res.ok) return;
          const srv = await res.json();
          window.__trackingSession = srv;
          renderTrackingMapOverlays();
        } catch {}
      }, 4000);
    }
  }

  // Bootstrap authenticated session
  initAuth();
`;
//# sourceMappingURL=interactions.js.map