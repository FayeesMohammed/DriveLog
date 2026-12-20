export const ADMIN_VIEWS_SCRIPT = `
  function computeAdminMetrics() {
    const period = appState.preset;
    const paidInvs = appState.invoices.filter((i) => i.status === 'PAID' && isIsoInIstPeriod(i.paidAt || i.issuedAt, period));
    const pendingVerifyInvs = appState.invoices.filter((i) => i.status === 'VERIFICATION_PENDING');

    const opRev = paidInvs.reduce((s, i) => s + i.schoolFeesSubtotal, 0);
    const gstCollected = paidInvs.reduce((s, i) => s + i.gstAmount, 0);
    const govtCollected = paidInvs.reduce((s, i) => s + i.govtFees, 0);
    const govtRemitted = appState.disbursements
      .filter((d) => d.type === 'GOVT_FEE_REMITTANCE' && d.status === 'SETTLED' && isIsoInIstPeriod(d.date, period))
      .reduce((s, d) => s + d.amount, 0);
    const govtPending = Math.max(0, govtCollected - govtRemitted);

    const byCategory = {
      COURSE_FEE: 0,
      EXTRA_LESSON: 0,
      LICENCE_SERVICE: 0,
      REFRESHER_LESSON: 0,
      TRIAL_LESSON: 0,
      ADD_ON: 0,
    };
    paidInvs.forEach((inv) => {
      (inv.lines || []).forEach((ln) => {
        if (!ln.isGovt && byCategory[ln.category] !== undefined) {
          byCategory[ln.category] += ln.amount;
        }
      });
    });

    const llTests = appState.officialTests.filter((t) => t.testType === 'LL_ONLINE_THEORY' && t.attemptNumber === 1 && isIsoInIstPeriod(t.scheduledAtUtc, period));
    const llPass = llTests.filter((t) => t.result === 'PASS').length;
    const dlTests = appState.officialTests.filter((t) => t.testType === 'DL_PRACTICAL' && t.attemptNumber === 1 && isIsoInIstPeriod(t.scheduledAtUtc, period));
    const dlPass = dlTests.filter((t) => t.result === 'PASS').length;

    return {
      opRev,
      gstCollected,
      govtCollected,
      govtPending,
      pendingVerifyCount: pendingVerifyInvs.length,
      byCategory,
      llRate: llTests.length ? Math.round((llPass / llTests.length) * 100) + '%' : '—',
      llSub: llPass + ' of ' + llTests.length + ' passed 1st attempt',
      dlRate: dlTests.length ? Math.round((dlPass / dlTests.length) * 100) + '%' : '—',
      dlSub: dlPass + ' of ' + dlTests.length + ' passed 1st attempt',
    };
  }

  function renderAdminDashboard() {
    const m = computeAdminMetrics();
    const activeEnq = appState.enquiries.filter((e) => e.status !== 'CONVERTED' && e.status !== 'LOST').length;
    const breakdowns = appState.vehicles.filter((v) => v.status === 'BREAKDOWN').length;
    const disruptedCount = appState.bookings.filter((b) => b.status === 'DISRUPTED').length;
    const maxCat = Math.max(1, ...Object.values(m.byCategory));

    const rangeLabel = appState.preset === 'TODAY'
      ? 'Today (' + fmtDateIST(new Date().toISOString()) + ')'
      : appState.preset === 'THIS_WEEK'
      ? 'This Week (14 Dec – 20 Dec 2026)'
      : 'This Month (01 Dec – 31 Dec 2026)';

    const activeSos = (appState.sosAlerts || []).filter((s) => !s.resolved);
    const isSuper = Boolean(window.__authUser && window.__authUser.is_super_admin);
    const allSchools = Array.isArray(window.__allSchools) ? window.__allSchools : [];
    const activeSid = window.__authUser ? window.__authUser.school_id : '';
    const pendingDocsCount = (appState.learners || []).filter((l) => (l.documents || []).some((d) => d.status === 'PENDING' || d.status === 'PENDING_VERIFICATION')).length;
    const pendingVerifyInvs = appState.invoices.filter((i) => i.status === 'VERIFICATION_PENDING');
    const pendingVerifyDocs = (appState.learners || []).filter((l) => (l.documents || []).some((d) => d.status === 'PENDING_VERIFICATION'));
    const totalPendingVerifications = m.pendingVerifyCount + pendingDocsCount;

    const superBanner = isSuper ? '<div class="card" style="padding:12px 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">' +
      '<div><strong>Multi-School Directory (' + allSchools.length + ')</strong> <span class="sub">Switch schools from the sidebar or inspect all schools</span></div>' +
      '<div class="toolbar">' +
        '<button class="btn btn-sm ' + (activeSid === 'ALL_SCHOOLS' ? 'primary' : '') + '" onclick="switchSuperAdminSchool(\\'ALL_SCHOOLS\\')">View All Combined</button>' +
        allSchools.slice(0, 4).map((s) => '<button class="btn btn-sm ' + (s.id === activeSid ? 'primary' : '') + '" onclick="switchSuperAdminSchool(\\'' + esc(s.id) + '\\')">' + esc(s.school_name) + '</button>').join('') +
      '</div>' +
    '</div>' : '';

    const sosBanner = activeSos.length ? activeSos.map((s) =>
      '<div class="alert-box danger" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-width:2px;">' +
        '<div><strong>🚨 URGENT SOS ALERT:</strong> ' + esc(s.triggeredBy) + ' (' + fmtEnum(s.role) + ') — ' + fmtEnum(s.type) +
          (s.note ? ' • ' + esc(s.note) : '') +
          '<div class="sub tabular" style="color:var(--danger);">Time: ' + fmtIST(s.createdAt) +
          (s.lat ? ' • Location: <a href="https://www.openstreetmap.org/?mlat=' + s.lat + '&mlon=' + s.lng + '#map=16/' + s.lat + '/' + s.lng + '" target="_blank" rel="noopener noreferrer">' + s.lat.toFixed(4) + ', ' + s.lng.toFixed(4) + ' ↗</a>' : '') +
          '</div></div>' +
        '<button class="btn btn-sm danger" onclick="resolveSosAlert(\\'' + s.id + '\\')">✓ Mark Resolved</button>' +
      '</div>'
    ).join('') : '';

    return sosBanner + superBanner + '' +
      '<div class="page-header">' +
        '<div>' +
          '<h1>Executive Overview</h1>' +
          '<p>' + rangeLabel + ' • Asia/Kolkata (IST)</p>' +
        '</div>' +
        '<div class="toolbar">' +
          '<div class="seg-track">' +
            ['TODAY', 'THIS_WEEK', 'THIS_MONTH'].map((p) =>
              '<button class="seg-btn ' + (appState.preset === p ? 'active' : '') + '" onclick="setPreset(\\'' + p + '\\')">' + fmtEnum(p) + '</button>'
            ).join('') +
          '</div>' +
          '<button class="btn" onclick="exportDashboardCsv()">⬇ Export CSV</button>' +
          '<button class="btn" onclick="openShareSummary()">📤 Share Summary</button>' +
          '<div class="quick-action-wrap">' +
            '<button type="button" class="btn primary" onclick="toggleQuickActionMenu(event)">+ Quick Action ▾</button>' +
            '<div class="quick-action-menu" id="quick-action-menu">' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();openEnquiryModal()">📋 + New Enquiry</button>' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();openAddLearnerModal()">🎓 + Add Learner</button>' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();openAddInstructorModal()">🧑‍🏫 + Add Instructor</button>' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();navigate(\\'instructors\\')">👥 Manage Instructors</button>' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();openBookingModal()">📅 + Book Lesson</button>' +
              '<button type="button" class="quick-action-item" onclick="closeQuickActionMenu();appState.financeTab=\\'UPI_SETTINGS\\';navigate(\\'finance\\')">📱 QR Settings</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid-4">' +
        '<div class="card interactive" onclick="navigate(\\'students\\')">' +
          '<div class="kpi-label"><span>Active Learners</span><span class="pill info">Live</span></div>' +
          '<div class="kpi-value">' + appState.learners.length + '</div>' +
          '<div class="sub">Pending Enquiries: <strong>' + activeEnq + '</strong></div>' +
        '</div>' +
        '<div class="card interactive" onclick="navigate(\\'licence\\')">' +
          '<div class="kpi-label"><span>Pass Rates (1st Attempt)</span><span class="pill success">RTO</span></div>' +
          '<div class="kpi-value text-success">' + m.llRate + ' / ' + m.dlRate + '</div>' +
          '<div class="sub">LL Theory • DL Practical</div>' +
        '</div>' +
        '<div class="card interactive" onclick="navigate(\\'finance\\')">' +
          '<div class="kpi-label"><span>Operating Revenue (Excl. GST)</span><span class="pill success">INR</span></div>' +
          '<div class="kpi-value">' + fmtINR(m.opRev) + '</div>' +
          '<div class="sub">GST: <strong>' + fmtINR(m.gstCollected) + '</strong> • Govt Pending: <strong>' + fmtINR(m.govtPending) + '</strong></div>' +
        '</div>' +
        '<div class="card interactive" onclick="navigate(\\'fleet\\')">' +
          '<div class="kpi-label"><span>Verifications &amp; Fleet</span>' + (totalPendingVerifications > 0 || breakdowns > 0 ? '<span class="pill warning">Attention</span>' : '<span class="pill success">Clear</span>') + '</div>' +
          '<div class="kpi-value">' + totalPendingVerifications + ' / ' + appState.vehicles.filter((v) => v.status === 'ACTIVE').length + '</div>' +
          '<div class="sub">Pending Checks • Active Vehicles (' + (disruptedCount > 0 ? disruptedCount + ' disrupted' : breakdowns + ' breakdown') + ')</div>' +
        '</div>' +
      '</div>' +

      '<div class="grid-2">' +
        '<div class="card">' +
          '<div class="card-head"><h2>Revenue &amp; Income Breakdown</h2><span class="sub">Excl. Govt Fees</span></div>' +
          Object.entries(m.byCategory).map(([k, v]) => {
            const pct = Math.round((v / maxCat) * 100);
            return '<div class="bar-row">' +
              '<span class="bar-label">' + fmtEnum(k) + '</span>' +
              '<div class="bar-track"><div class="bar-fill" style="width:' + Math.max(pct, v > 0 ? 6 : 0) + '%"></div></div>' +
              '<span class="bar-val">' + fmtINR(v) + '</span>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><h2>Pending Verifications Queue</h2><button class="btn btn-sm" ' + (totalPendingVerifications === 0 ? 'disabled title="No unverified items"' : 'onclick="appState.financeTab=\\'VERIFICATIONS\\';navigate(\\'finance\\')"') + '>Open Finance →</button></div>' +
          (pendingVerifyInvs.length || pendingVerifyDocs.length ? '<div style="display:flex;flex-direction:column;gap:8px;">' +
            pendingVerifyInvs.slice(0, 3).map((inv) => {
              const l = getLearner(inv.learnerId);
              return '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-elevated);gap:8px;">' +
                '<div><strong>' + esc(inv.invoiceNumber) + '</strong> — ' + esc(l ? l.fullName : 'Learner') + '<div class="sub tabular">' + fmtINR(inv.grandTotal) + ' • UTR: ' + esc(inv.utrNumber || 'Submitted') + '</div></div>' +
                '<button class="btn btn-sm primary" onclick="appState.financeTab=\\'VERIFICATIONS\\';navigate(\\'finance\\')">Verify</button>' +
              '</div>';
            }).join('') +
            pendingVerifyDocs.slice(0, 3).map((l) =>
              '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid var(--border);border-radius:var(--radius-sm);background:var(--surface-elevated);gap:8px;">' +
                '<div><strong>' + esc(l.fullName) + '</strong><div class="sub">Learner documents awaiting approval</div></div>' +
                '<button class="btn btn-sm primary" onclick="openDrawer(\\'LEARNER\\', \\'' + l.id + '\\')">Verify</button>' +
              '</div>'
            ).join('') +
          '</div>' : '<div class="empty-state" style="padding:24px;">All payment proofs and learner documents are verified.</div>') +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>Fleet Running Cost &amp; Breakdowns</h2><button class="btn btn-sm" onclick="navigate(\\'fleet\\')">Manage Fleet →</button></div>' +
        (appState.vehicles.length ? '<div class="table-wrap"><table><thead><tr><th>Vehicle</th><th>Cost / km</th><th>Disbursements</th><th>Status</th></tr></thead><tbody>' +
        appState.vehicles.map((v) => {
          const vDisb = appState.disbursements.filter((d) => d.vehicleId === v.id).reduce((s, d) => s + d.amount, 0);
          const cpk = v.runningKmSinceLog > 0 ? (vDisb / v.runningKmSinceLog) : 0;
          const tone = v.status === 'ACTIVE' ? 'success' : 'danger';
          return '<tr class="clickable" onclick="openDrawer(\\'VEHICLE\\', \\'' + v.id + '\\')">' +
            '<td><strong>' + esc(v.registrationNumber) + '</strong><div class="sub">' + esc(v.make + ' ' + v.model) + '</div></td>' +
            '<td class="tabular">' + (cpk > 0 ? fmtINR(cpk) : '₹0.00') + '</td>' +
            '<td class="tabular">' + fmtINR(vDisb) + '</td>' +
            '<td><span class="pill ' + tone + '">' + fmtEnum(v.status) + '</span></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>' : '<div class="empty-state" style="padding:20px;">No vehicles added yet. Add fleet vehicles to monitor Cost/km and breakdowns.</div>') +
      '</div>';
  }

  function renderAdminEnquiries() {
    const tabs = ['ALL', 'NEW', 'FOLLOW_UP', 'TRIAL_SCHEDULED', 'READY_TO_ADMIT', 'CONVERTED', 'LOST'];
    const q = appState.searchQuery.toLowerCase();
    const rows = appState.enquiries.filter((e) => {
      if (appState.enqTab !== 'ALL' && e.status !== appState.enqTab) return false;
      if (q && !(e.fullName.toLowerCase().includes(q) || e.phone.includes(q) || (e.email || '').toLowerCase().includes(q))) return false;
      return true;
    });

    return '' +
      '<div class="page-header">' +
        '<div><h1>Enquiries & Trials</h1><p>Track walk-ins, follow-ups, trial drives, digital signatures, and 1-click learner admission.</p></div>' +
        '<div class="toolbar">' +
          '<input class="search-input" placeholder="Filter by name or phone..." value="' + esc(appState.searchQuery) + '" oninput="appState.searchQuery=this.value;renderPage()" />' +
          '<button class="btn primary" onclick="openEnquiryModal()">+ New Enquiry</button>' +
        '</div>' +
      '</div>' +
      '<div class="tabs-bar">' +
        tabs.map((t) => {
          const cnt = t === 'ALL' ? appState.enquiries.length : appState.enquiries.filter((e) => e.status === t).length;
          return '<button class="tab-btn ' + (appState.enqTab === t ? 'active' : '') + '" onclick="appState.enqTab=\\'' + t + '\\';renderPage()">' +
            (t === 'ALL' ? 'All' : fmtEnum(t)) + ' <span class="chip-count">' + cnt + '</span></button>';
        }).join('') +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr>' +
        '<th>Prospect</th><th>Phone</th><th>Source</th><th>Licence Status</th><th>Transmission</th><th>Created (IST)</th><th>Status</th><th>Action</th>' +
      '</tr></thead><tbody>' +
      (rows.length ? rows.map((e) => {
        const tone = e.status === 'CONVERTED' ? 'success' : e.status === 'LOST' ? 'danger' : e.status === 'TRIAL_SCHEDULED' ? 'indigo' : 'info';
        return '<tr class="clickable" onclick="openDrawer(\\'ENQUIRY\\', \\'' + e.id + '\\')">' +
          '<td><strong>' + esc(e.fullName) + '</strong><div class="sub">' + esc(e.email || 'No email') + '</div></td>' +
          '<td class="tabular">' + esc(e.phone) + '</td>' +
          '<td>' + fmtEnum(e.source) + '</td>' +
          '<td>' + fmtEnum(e.existingLicenceStatus) + '</td>' +
          '<td>' + fmtEnum(e.preferredTransmission) + '</td>' +
          '<td class="sub tabular">' + fmtIST(e.createdAt) + '</td>' +
          '<td><span class="pill ' + tone + '">' + fmtEnum(e.status) + '</span></td>' +
          '<td><button class="btn btn-sm" onclick="event.stopPropagation();openDrawer(\\'ENQUIRY\\', \\'' + e.id + '\\')">Open</button></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8" class="empty-state">No enquiries match this filter.</td></tr>') +
      '</tbody></table></div></div>';
  }

  function renderAdminLearners() {
    const q = appState.searchQuery.toLowerCase();
    const hasPendingDoc = (l) => (l.documents || []).some((d) => d.status === 'PENDING' || d.status === 'PENDING_VERIFICATION' || d.status === 'REJECTED');
    const pendingDocsCount = appState.learners.filter(hasPendingDoc).length;
    const rows = appState.learners.filter((l) => {
      if (appState.learnerFilter === 'PENDING_DOCS' && !hasPendingDoc(l)) return false;
      if (q && !(l.fullName.toLowerCase().includes(q) || (l.phone || '').includes(q))) return false;
      return true;
    });
    return '' +
      '<div class="page-header">' +
        '<div><h1>Learners</h1><p>Enrolled learners, course completion, skill assessments, and document verification.</p></div>' +
        '<div class="toolbar">' +
          '<input class="search-input" placeholder="Search learners..." value="' + esc(appState.searchQuery) + '" oninput="appState.searchQuery=this.value;renderPage()" />' +
          ((appState.role === 'ADMIN' || appState.role === 'OFFICE') && appState.learners.length > 0 ? '<button class="btn danger" onclick="confirmDeleteAllLearners()">🗑 Delete All</button>' : '') +
          '<button class="btn primary" onclick="openAddLearnerModal()">+ Add Learner</button>' +
        '</div>' +
      '</div>' +
      '<div class="tabs-bar">' +
        '<button class="tab-btn ' + (appState.learnerFilter !== 'PENDING_DOCS' ? 'active' : '') + '" onclick="appState.learnerFilter=\\'ALL\\';renderPage()">All Learners <span class="chip-count">' + appState.learners.length + '</span></button>' +
        '<button class="tab-btn ' + (appState.learnerFilter === 'PENDING_DOCS' ? 'active' : '') + '" onclick="appState.learnerFilter=\\'PENDING_DOCS\\';renderPage()">Pending Docs <span class="chip-count">' + pendingDocsCount + '</span></button>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr>' +
        '<th>Learner</th><th>Instructor</th><th>Course Progress</th><th>Licence Stage</th><th>Verification</th><th>Action</th>' +
      '</tr></thead><tbody>' +
      (rows.length ? rows.map((l) => {
        const inst = getInstructor(l.instructorId);
        const pct = Math.round((l.lessonsCompleted / Math.max(1, l.lessonsTotal)) * 100);
        const stageTone = l.licenceStage === 'COMPLETED' ? 'success' : l.licenceStage === 'WAITING_LL_PERIOD' ? 'warning' : 'info';
        const pend = hasPendingDoc(l);
        return '<tr class="clickable" onclick="openDrawer(\\'LEARNER\\', \\'' + l.id + '\\')">' +
          '<td><strong>' + esc(l.fullName) + '</strong><div class="sub tabular">' + esc(l.phone) + (l.vehicleChoice ? ' • ' + fmtEnum(l.vehicleChoice) : '') + '</div></td>' +
          '<td>' + esc(inst ? inst.fullName : 'Unassigned') + '</td>' +
          '<td style="min-width:170px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:4px;"><span>' + l.lessonsCompleted + ' / ' + l.lessonsTotal + ' lessons</span><span class="tabular">' + pct + '%</span></div>' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '</td>' +
          '<td><span class="pill ' + stageTone + '">' + fmtEnum(l.licenceStage) + '</span></td>' +
          '<td>' + (pend ? '<span class="pill warning">Pending Docs</span>' : '<span class="pill success">Verified</span>') + '</td>' +
          '<td><div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm" onclick="event.stopPropagation();openDrawer(\\'LEARNER\\', \\'' + l.id + '\\')">Verify / View</button>' +
            ((appState.role === 'ADMIN' || appState.role === 'OFFICE') ? '<button class="btn btn-sm danger" onclick="event.stopPropagation();confirmDeleteLearner(\\'' + l.id + '\\', \\'' + esc(l.fullName) + '\\')">🗑 Delete</button>' : '') +
          '</div></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6" class="empty-state">No learners match this filter.</td></tr>') +
      '</tbody></table></div></div>';
  }

  function renderAdminInstructors() {
    return '' +
      '<div class="page-header">' +
        '<div><h1>Instructors</h1><p>Manage driving instructors, gender preferences, vehicle assignments, and salary / payout agreements.</p></div>' +
        '<button class="btn primary" onclick="openAddInstructorModal()">+ Add Instructor</button>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr>' +
        '<th>Emp ID</th><th>Instructor</th><th>Gender</th><th>Categories & Transmissions</th><th>Salary / Payout</th><th>Status</th><th>Actions</th>' +
      '</tr></thead><tbody>' +
      (appState.instructors.length ? appState.instructors.map((i) => '' +
        '<tr class="clickable" onclick="openDrawer(\\'INSTRUCTOR\\', \\'' + i.id + '\\')">' +
          '<td class="tabular"><strong>' + esc(i.employeeId) + '</strong></td>' +
          '<td><strong>' + esc(i.fullName) + '</strong><div class="sub tabular">' + esc(i.phone) + '</div></td>' +
          '<td>' + fmtEnum(i.gender) + '</td>' +
          '<td>' + i.categories.map(fmtEnum).join(', ') + '<div class="sub">' + i.transmissions.map(fmtEnum).join(' • ') + '</div></td>' +
          '<td class="tabular"><strong>' + fmtINR(i.payoutRate) + '</strong> <span class="sub">(' + fmtEnum(i.payoutType) + ')</span>' +
            (i.baseSalary ? '<div class="sub">Base: ' + fmtINR(i.baseSalary) + '</div>' : '') +
            (i.payoutUpdatedAt ? '<div class="sub">Updated ' + fmtDateIST(i.payoutUpdatedAt) + ' by ' + esc(i.payoutUpdatedBy || '') + '</div>' : '') +
          '</td>' +
          '<td><span class="pill ' + (i.status === 'ON_LEAVE' ? 'warning' : 'success') + '">' + fmtEnum(i.status) + '</span></td>' +
          '<td><div style="display:flex;gap:6px;flex-wrap:wrap;"><button class="btn btn-sm" onclick="event.stopPropagation();openEditInstructorPayoutModal(\\'' + i.id + '\\')">Edit Salary / Payout</button>' +
            ((appState.role === 'ADMIN' || appState.role === 'OFFICE') ? '<button class="btn btn-sm danger" onclick="event.stopPropagation();confirmDeleteInstructor(\\'' + i.id + '\\', \\'' + esc(i.fullName) + '\\')">🗑 Delete</button>' : '') +
          '</div></td>' +
        '</tr>'
      ).join('') : '<tr><td colspan="7" class="empty-state">No instructors added yet — click "+ Add Instructor" to onboard your first instructor.</td></tr>') +
      '</tbody></table></div></div>';
  }

  function renderAdminCourses() {
    const cat = appState.courseCat || 'ALL';
    const filtered = appState.courses.filter((c) => {
      if (cat === 'ALL') return c.active;
      if (cat === 'COURSE_ONLY') return c.productType === 'COURSE_PACKAGE' && !c.requiresLicenceTrack;
      if (cat === 'WITH_LICENCE') return c.productType === 'COURSE_PACKAGE' && Boolean(c.requiresLicenceTrack);
      if (cat === 'ADD_ONS') return c.productType !== 'COURSE_PACKAGE';
      if (cat === 'INACTIVE') return !c.active;
      return true;
    });

    return '' +
      '<div class="page-header">' +
        '<div><h1>Courses &amp; Pricing</h1><p>Configure active packages, licence-track bundles, add-ons, GST splits, and live learner pricing.</p></div>' +
        '<div class="toolbar">' +
          '<button class="btn primary" onclick="openCourseModal(null)">+ Create Plan / Course</button>' +
        '</div>' +
      '</div>' +

      '<div class="toolbar">' +
        '<div class="seg-track">' +
          [
            ['ALL', 'All Active Packages'],
            ['COURSE_ONLY', 'Course Only'],
            ['WITH_LICENCE', 'With Licence Service'],
            ['ADD_ONS', 'Add-Ons & Refreshers'],
            ['INACTIVE', 'Inactive (' + appState.courses.filter((c) => !c.active).length + ')'],
          ].map(([k, lbl]) =>
            '<button class="seg-btn ' + (cat === k ? 'active' : '') + '" onclick="appState.courseCat=\\'' + k + '\\';saveState(true);renderPage()">' + lbl + '</button>'
          ).join('') +
        '</div>' +
      '</div>' +

      (filtered.length ? '<div class="pricing-grid">' +
        filtered.map((c) => {
          const gstAmt = Math.round((Number(c.basePrice || 0) * Number(c.gstPercent || 0)) / 100);
          const govtAmt = Number(c.govtFee || 0);
          const features = Array.isArray(c.features) && c.features.length ? c.features : [
            c.lessonCount + ' Practical Lessons (' + c.durationMins + ' mins each)',
            c.requiresDualControl ? 'Dual-Control Safety Vehicle' : 'Standard Training Vehicle',
            c.includesTheory ? 'RTO Theory & Mock Test Prep Included' : 'On-Road Practical Focus',
            c.requiresLicenceTrack ? 'LL & DL Application Tracking' : 'Skill Refresher Certification',
          ];
          return '<div class="pricing-card ' + (c.isPopular ? 'popular ' : '') + (!c.active ? 'inactive' : '') + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
              '<span class="pill tabular">' + esc(c.code) + '</span>' +
              '<div style="display:flex;gap:6px;align-items:center;">' +
                (c.isPopular ? '<span class="popular-badge">Popular</span>' : '') +
                '<span class="pill ' + (c.active ? 'success' : '') + '">' + (c.active ? 'Active' : 'Inactive') + '</span>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<h3 style="margin:0 0 2px;font-size:1.05rem;">' + esc(c.name) + '</h3>' +
              '<div class="sub">' + fmtEnum(c.productType) + '</div>' +
            '</div>' +
            '<div>' +
              '<div class="pricing-price">' + fmtINR(c.basePrice) + ' <span class="sub" style="font-size:0.78rem;font-weight:500;">Base Fee</span></div>' +
              '<div class="sub tabular" style="margin-top:3px;">+ ' + c.gstPercent + '% GST (' + fmtINR(gstAmt) + ')' + (govtAmt > 0 ? ' + Govt Fee (' + fmtINR(govtAmt) + ')' : '') + ' = <strong>' + fmtINR(c.totalPrice + govtAmt) + '</strong></div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
              (c.requiresDualControl ? '<span class="pill info">Dual Control</span>' : '') +
              (c.includesSimulator ? '<span class="pill">Simulator</span>' : '') +
              (c.includesTheory ? '<span class="pill">Theory</span>' : '') +
            '</div>' +
            '<ul class="feature-list">' +
              features.map((f) => '<li><span class="feature-check">✓</span><span>' + esc(f) + '</span></li>').join('') +
            '</ul>' +
            '<div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;gap:8px;justify-content:space-between;align-items:center;">' +
              '<div style="display:flex;gap:6px;">' +
                '<button class="btn btn-sm" onclick="openCourseModal(\\'' + c.id + '\\')">Edit</button>' +
                '<button class="btn btn-sm" onclick="toggleCourseActive(\\'' + c.id + '\\')">' + (c.active ? 'Deactivate' : 'Activate') + '</button>' +
              '</div>' +
              '<button class="btn btn-sm primary" onclick="openAddLearnerModal()">Assign</button>' +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' : '<div class="card"><div class="empty-state">No courses in this category yet. Click <strong>+ Create Plan / Course</strong> to add one.</div></div>') +

      '<div class="card"><div class="card-head"><h2>Course Price Change History Log</h2><span class="sub">Recorded automatically on every price edit (IST)</span></div>' +
        ((appState.coursePriceLogs || []).length ? '<div class="table-wrap"><table><thead><tr><th>Course</th><th>Previous Total</th><th>New Total</th><th>Updated By</th><th>Updated At (IST)</th></tr></thead><tbody>' +
          appState.coursePriceLogs.map((lg) => '<tr><td><strong>' + esc(lg.courseCode) + '</strong> — ' + esc(lg.courseName) + '</td><td class="tabular">' + fmtINR(lg.previousTotalPrice) + '</td><td class="tabular"><strong>' + fmtINR(lg.newTotalPrice) + '</strong></td><td>' + esc(lg.updatedBy) + '</td><td class="sub tabular">' + fmtIST(lg.updatedAt) + '</td></tr>').join('') +
        '</tbody></table></div>' : '<div class="empty-state">No price changes logged yet.</div>') +
      '</div>';
  }

  function renderAdminScheduling() {
    const disrupted = appState.bookings.filter((b) => b.status === 'DISRUPTED');
    const activeVehs = appState.vehicles.filter((v) => v.status === 'ACTIVE');
    const filteredBookings = appState.calView === 'LIST'
      ? appState.bookings
      : appState.bookings.filter((b) => isIsoInIstPeriod(b.startAtUtc, appState.calView));
    return '' +
      '<div class="page-header">' +
        '<div><h1>Scheduling & Calendar</h1><p>Conflict-free booking calendar in Asia/Kolkata (IST) with breakdown recovery.</p></div>' +
        '<div class="toolbar">' +
          ['DAY', 'WEEK', 'MONTH', 'LIST'].map((v) => '<button class="btn ' + (appState.calView === v ? 'active' : '') + '" onclick="appState.calView=\\'' + v + '\\';renderPage()">' + v + '</button>').join('') +
          '<button class="btn primary" onclick="openBookingModal()">+ Book Lesson</button>' +
        '</div>' +
      '</div>' +

      (disrupted.length ? '<div class="alert-box danger" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
        '<div><strong>⚠ Breakdown Recovery Alert:</strong> ' + disrupted.length + ' lesson(s) disrupted due to vehicle breakdown. Reassign to an available backup vehicle immediately.</div>' +
        (activeVehs.length ? '<button class="btn btn-sm primary" onclick="reassignDisruptedBooking(\\'' + disrupted[0].id + '\\', \\'' + activeVehs[0].id + '\\')">Reassign to ' + esc(activeVehs[0].registrationNumber) + '</button>' : '') +
      '</div>' : '') +

      (appState.calView === 'LIST' ?
        '<div class="card"><div class="table-wrap"><table><thead><tr><th>Time (IST)</th><th>Learner</th><th>Instructor</th><th>Vehicle</th><th>Type</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        filteredBookings.map((b) => {
          const l = getLearner(b.learnerId);
          const i = getInstructor(b.instructorId);
          const v = getVehicle(b.vehicleId);
          const tone = b.status === 'COMPLETED' ? 'success' : b.status === 'CANCELLED' || b.status === 'DISRUPTED' ? 'danger' : 'info';
          return '<tr>' +
            '<td class="tabular">' + fmtIST(b.startAtUtc) + '</td>' +
            '<td><strong>' + esc(l ? l.fullName : '—') + '</strong></td>' +
            '<td>' + esc(i ? i.fullName : '—') + '</td>' +
            '<td class="tabular">' + esc(v ? v.registrationNumber : '—') + '</td>' +
            '<td>' + fmtEnum(b.bookingType) + '</td>' +
            '<td><span class="pill ' + tone + '">' + fmtEnum(b.status) + '</span></td>' +
            '<td>' +
              (b.status === 'CONFIRMED' ? '<button class="btn btn-sm danger" onclick="cancelBookingById(\\'' + b.id + '\\')">Cancel</button>' :
               b.status === 'DISRUPTED' && activeVehs.length ? '<button class="btn btn-sm primary" onclick="reassignDisruptedBooking(\\'' + b.id + '\\', \\'' + activeVehs[0].id + '\\')">Reassign</button>' : '—') +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div></div>'
      :
        '<div class="card"><div class="card-head"><h3>' + fmtEnum(appState.calView) + ' Schedule (IST)</h3><span class="sub">' + filteredBookings.length + ' lesson(s) in selected period</span></div>' +
        (filteredBookings.length ? '<div class="cal-grid">' +
          filteredBookings.map((b) => {
            const l = getLearner(b.learnerId);
            const i = getInstructor(b.instructorId);
            const v = getVehicle(b.vehicleId);
            const tone = b.status === 'COMPLETED' ? 'success' : b.status === 'CANCELLED' || b.status === 'DISRUPTED' ? 'danger' : 'info';
            return '<div class="cal-slot">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;"><span class="pill ' + tone + '">' + fmtEnum(b.status) + '</span><span class="sub">' + fmtEnum(b.bookingType) + '</span></div>' +
              '<strong>' + esc(l ? l.fullName : 'Learner') + '</strong>' +
              '<div class="sub tabular">🕒 ' + fmtIST(b.startAtUtc) + '</div>' +
              '<div class="sub">🧑‍🏫 ' + esc(i ? i.fullName : '—') + ' • 🚗 ' + esc(v ? v.registrationNumber : '—') + '</div>' +
              (b.notes ? '<div class="sub" style="font-style:italic;">' + esc(b.notes) + '</div>' : '') +
              '<div class="cal-slot-foot">' +
                (b.status === 'CONFIRMED' ? '<button class="btn btn-sm danger" onclick="cancelBookingById(\\'' + b.id + '\\')">Cancel</button>' : '') +
                (b.status === 'DISRUPTED' && activeVehs.length ? '<button class="btn btn-sm primary" onclick="reassignDisruptedBooking(\\'' + b.id + '\\', \\'' + activeVehs[0].id + '\\')">Reassign to ' + esc(activeVehs[0].registrationNumber) + '</button>' : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' : '<div class="empty-state">No lessons scheduled for ' + fmtEnum(appState.calView) + '.</div>') + '</div>'
      );
  }

  function renderAdminFleet() {
    return '' +
      '<div class="page-header">' +
        '<div><h1>Fleet & Vehicles</h1><p>Dual-control vehicles, fuel/maintenance logs, traffic fines, and breakdown recovery.</p></div>' +
        '<button class="btn primary" onclick="openAddVehicleModal()">+ Add Vehicle</button>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr>' +
        '<th>Registration</th><th>Make & Model</th><th>Transmission</th><th>Dual Control</th><th>Odometer</th><th>Insurance / PUC</th><th>Status</th><th>Action</th>' +
      '</tr></thead><tbody>' +
      appState.vehicles.map((v) => {
        const tone = v.status === 'ACTIVE' ? 'success' : 'danger';
        return '<tr class="clickable" onclick="openDrawer(\\'VEHICLE\\', \\'' + v.id + '\\')">' +
          '<td class="tabular"><strong>' + esc(v.registrationNumber) + '</strong></td>' +
          '<td>' + esc(v.make + ' ' + v.model) + ' (' + v.year + ')</td>' +
          '<td>' + fmtEnum(v.transmission) + '</td>' +
          '<td>' + (v.hasDualControl ? '<span class="pill info">Dual Control</span>' : 'Standard') + '</td>' +
          '<td class="tabular">' + v.odometerKm.toLocaleString('en-IN') + ' km</td>' +
          '<td class="sub tabular">Ins: ' + v.insuranceExpiry + '<br/>PUC: ' + v.pucExpiry + '</td>' +
          '<td><span class="pill ' + tone + '">' + fmtEnum(v.status) + '</span></td>' +
          '<td><button class="btn btn-sm" onclick="event.stopPropagation();openDrawer(\\'VEHICLE\\', \\'' + v.id + '\\')">Manage</button></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div></div>';
  }

  function renderAdminLicence() {
    return '' +
      '<div class="page-header">' +
        '<div><h1>Licence & Official Tests</h1><p>7-stage RTO licence lifecycle tracker, official test recording, and mock test readiness oversight.</p></div>' +
        '<button class="btn primary" onclick="openOfficialTestModal()">+ Record Official Test</button>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Learner Licence Lifecycle Tracker</h2>' +
        appState.learners.map((l) => {
          const curIdx = LICENCE_STAGES.findIndex((s) => s.key === l.licenceStage);
          return '<div style="padding:14px 0;border-bottom:1px solid var(--border);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
              '<div><strong>' + esc(l.fullName) + '</strong> <span class="sub">• LL: ' + esc(l.llNumber || 'Pending') + (l.dlNumber ? ' • DL: ' + esc(l.dlNumber) : '') + '</span></div>' +
              '<span class="pill ' + (l.licenceStage === 'COMPLETED' ? 'success' : 'warning') + '">' + fmtEnum(l.licenceStage) + '</span>' +
            '</div>' +
            '<div class="stepper">' +
              LICENCE_STAGES.map((st, idx) => {
                const cls = idx < curIdx ? 'done' : idx === curIdx ? 'current' : '';
                return '<div class="step-node ' + cls + '"><div class="step-dot">' + (idx < curIdx ? '✓' : idx + 1) + '</div><div class="step-label">' + st.label + '</div></div>';
              }).join('') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card"><h2>Official RTO Tests</h2><div class="table-wrap"><table><thead><tr><th>Learner</th><th>Test</th><th>Attempt</th><th>Date (IST)</th><th>Result</th></tr></thead><tbody>' +
        appState.officialTests.map((t) => {
          const l = getLearner(t.learnerId);
          return '<tr><td><strong>' + esc(l ? l.fullName : '—') + '</strong></td><td>' + fmtEnum(t.testType) + '</td><td class="tabular">#' + t.attemptNumber + '</td><td class="sub tabular">' + fmtIST(t.scheduledAtUtc) + '</td><td><span class="pill ' + (t.result === 'PASS' ? 'success' : 'danger') + '">' + fmtEnum(t.result) + '</span></td></tr>';
        }).join('') +
        '</tbody></table></div></div>' +
        '<div class="card"><h2>Multilingual RTO Mock Test Oversight</h2><div class="table-wrap"><table><thead><tr><th>Learner</th><th>Language</th><th>Score</th><th>Readiness</th></tr></thead><tbody>' +
        appState.mockAttempts.map((a) => {
          const l = getLearner(a.learnerId);
          const langLabel = a.language === 'ml' ? 'Malayalam' : a.language === 'hi' ? 'Hindi' : 'English';
          return '<tr><td><strong>' + esc(l ? l.fullName : '—') + '</strong></td><td>' + langLabel + '</td><td class="tabular">' + a.score + '/' + a.total + ' (' + a.percent + '%)</td><td><span class="pill ' + (a.percent >= 80 ? 'success' : 'warning') + '">' + (a.percent >= 80 ? 'Ready for Official Test' : 'Needs Practice') + '</span></td></tr>';
        }).join('') +
        '</tbody></table></div></div>' +
      '</div>';
  }

  function renderAdminFinance() {
    const pendingVerif = appState.invoices.filter((i) => i.status === 'VERIFICATION_PENDING');
    const isAdmin = appState.role === 'ADMIN';
    if (!isAdmin && appState.financeTab === 'UPI_SETTINGS') appState.financeTab = 'INVOICES';
    const tabs = [
      { id: 'INVOICES', label: 'Invoices & Receipts', count: appState.invoices.length },
      { id: 'VERIFICATIONS', label: 'Payment Verifications', count: pendingVerif.length },
      ...(isAdmin ? [{ id: 'UPI_SETTINGS', label: 'UPI / GPay QR Settings', count: null }] : []),
      { id: 'DISBURSEMENTS', label: 'Outgoing Disbursements', count: appState.disbursements.length },
    ];

    let bodyHtml = '';
    if (appState.financeTab === 'INVOICES') {
      bodyHtml = '<div class="card"><div class="card-head"><h2>GST Invoices (Section A: School Fees + 18% GST | Section B: Pass-Through Govt Fees)</h2><button class="btn primary btn-sm" onclick="openCreateInvoiceModal()">+ Create Invoice</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Invoice #</th><th>Learner</th><th>School Fees</th><th>18% GST</th><th>Govt Fees</th><th>Grand Total</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
        appState.invoices.map((i) => {
          const l = getLearner(i.learnerId);
          const tone = i.status === 'PAID' ? 'success' : i.status === 'VERIFICATION_PENDING' ? 'warning' : i.status === 'REJECTED' ? 'danger' : 'info';
          return '<tr>' +
            '<td class="tabular"><strong>' + esc(i.invoiceNumber) + '</strong></td>' +
            '<td>' + esc(l ? l.fullName : '—') + '<div class="sub">' + esc(i.title) + '</div></td>' +
            '<td class="tabular">' + fmtINR(i.schoolFeesSubtotal) + '</td>' +
            '<td class="tabular">' + fmtINR(i.gstAmount) + '</td>' +
            '<td class="tabular">' + fmtINR(i.govtFees) + '</td>' +
            '<td class="tabular"><strong>' + fmtINR(i.grandTotal) + '</strong></td>' +
            '<td><span class="pill ' + tone + '">' + fmtEnum(i.status) + '</span></td>' +
            '<td>' +
              (i.status === 'PAID'
                ? '<button class="btn btn-sm" onclick="openReceiptModal(\\'' + i.id + '\\')">GST Receipt</button>'
                : '<button class="btn btn-sm primary" onclick="recordAdminPayment(\\'' + i.id + '\\')">Record Payment</button>') +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div></div>';
    } else if (appState.financeTab === 'VERIFICATIONS') {
      bodyHtml = '<div class="card"><div class="card-head"><h2>Learner GPay / UPI Payment Verification Queue</h2><span class="sub">Review UTR & screenshot before marking invoice Paid</span></div>' +
        (pendingVerif.length ? '<div class="grid-2">' + pendingVerif.map((i) => {
          const l = getLearner(i.learnerId);
          return '<div class="card" style="border-color:#FDE68A;background:#FFFBEB;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong>' + esc(i.invoiceNumber) + ' — ' + esc(l ? l.fullName : '') + '</strong><span class="pill warning">Verification Pending</span></div>' +
            '<div class="sub" style="margin-bottom:8px;">Amount: <strong class="tabular">' + fmtINR(i.grandTotal) + '</strong> • Method: <strong>' + esc(i.paymentMethod || 'GPay / UPI') + '</strong> • UTR: <strong class="tabular">' + esc(i.utrNumber) + '</strong></div>' +
            (i.proofScreenshot ? '<div style="margin-bottom:10px;"><img src="' + i.proofScreenshot + '" alt="Payment Proof" style="max-height:170px;border-radius:8px;border:1px solid var(--border);" /></div>' : '<div class="alert-box info" style="margin-bottom:10px;">UTR submitted without image attachment.</div>') +
            '<div style="display:flex;gap:8px;">' +
              '<button class="btn btn-sm success" onclick="approveUpiPayment(\\'' + i.id + '\\')">✓ Approve & Mark Paid</button>' +
              '<button class="btn btn-sm danger" onclick="rejectUpiPayment(\\'' + i.id + '\\')">✕ Reject</button>' +
            '</div>' +
          '</div>';
        }).join('') + '</div>' : '<div class="empty-state">No learner UPI proofs pending verification.</div>') +
      '</div>';
    } else if (appState.financeTab === 'UPI_SETTINGS') {
      const upi = appState.upiSettings;
      bodyHtml = '<div class="grid-2">' +
        '<div class="card"><h2>Official School GPay / UPI QR Settings</h2>' +
          '<div class="form-group"><label>Official UPI ID *</label><input class="text-input" id="admin-upi-id" value="' + esc(upi.upiId) + '" /></div>' +
          '<div class="form-group"><label>Account Holder / School Name *</label><input class="text-input" id="admin-upi-name" value="' + esc(upi.accountHolder) + '" /></div>' +
          '<div class="form-group"><label>Checkout Instructions</label><textarea class="textarea-input" id="admin-upi-notes">' + esc(upi.instructions) + '</textarea></div>' +
          '<div class="form-group"><label>Upload Official GPay / UPI QR Image (PNG, JPG, WEBP)</label>' +
            '<label class="qr-dropzone" for="admin-qr-file"><div>📤 Click to upload QR scanner image</div><div class="sub">Saved securely and displayed immediately in Learner Checkout</div><input id="admin-qr-file" type="file" accept="image/png,image/jpeg,image/webp" style="display:none;" onchange="handleAdminQrUpload(event)" /></label>' +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:8px;">' +
            '<button class="btn primary" onclick="saveUpiSettings()">Save UPI Settings</button>' +
            (upi.qrDataUrl ? '<button class="btn danger" onclick="removeAdminQr()">Remove QR Image</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card"><h2>Live Learner Checkout Preview</h2><p class="sub">This is what learners see when they click "Pay Now via GPay / UPI".</p>' +
          '<div style="text-align:center;padding:16px;background:var(--surface-subtle);border-radius:10px;margin-top:10px;">' +
            (upi.qrDataUrl
              ? '<img class="qr-preview-img" src="' + upi.qrDataUrl + '" alt="School UPI QR" />'
              : '<div style="padding:24px;border:1px dashed var(--border-strong);border-radius:8px;background:#fff;display:inline-block;"><div style="font-size:2rem;">📱</div><div class="sub">No custom QR uploaded yet</div></div>') +
            '<div style="margin-top:10px;"><strong>' + esc(upi.accountHolder) + '</strong></div>' +
            '<div class="sub tabular">' + esc(upi.upiId) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    } else {
      bodyHtml = '<div class="card"><div class="card-head"><h2>Outgoing Disbursements (Fuel, Maintenance, Fines & Govt Fees)</h2><button class="btn primary btn-sm" onclick="openDisbursementModal()">+ Log Disbursement</button></div>' +
        '<div class="table-wrap"><table><thead><tr><th>Number</th><th>Type</th><th>Payee</th><th>Vehicle</th><th>Amount</th><th>Status</th></tr></thead><tbody>' +
        appState.disbursements.map((d) => {
          const v = d.vehicleId ? getVehicle(d.vehicleId) : null;
          return '<tr><td class="tabular"><strong>' + esc(d.number) + '</strong></td><td>' + fmtEnum(d.type) + '</td><td>' + esc(d.payee) + '</td><td class="tabular">' + esc(v ? v.registrationNumber : '—') + '</td><td class="tabular"><strong>' + fmtINR(d.amount) + '</strong></td><td><span class="pill ' + (d.status === 'SETTLED' ? 'success' : 'warning') + '">' + fmtEnum(d.status) + '</span></td></tr>';
        }).join('') +
        '</tbody></table></div></div>';
    }

    return '' +
      '<div class="page-header">' +
        '<div><h1>GST Invoices, Payments & UPI QR</h1><p>Manage GST invoices, review learner UPI payment proofs, configure QR scanner, and track disbursements.</p></div>' +
      '</div>' +
      '<div class="tabs-bar">' +
        tabs.map((t) => {
          const isDisabled = t.id === 'VERIFICATIONS' && t.count === 0;
          return '<button class="tab-btn ' + (appState.financeTab === t.id ? 'active' : '') + '" ' + (isDisabled ? 'disabled title="No unverified payments"' : 'onclick="appState.financeTab=\\'' + t.id + '\\';renderPage()"') + '>' + t.label + (t.count !== null ? ' <span class="chip-count">' + t.count + '</span>' : '') + '</button>';
        }).join('') +
      '</div>' +
      bodyHtml;
  }

  function renderAdminPayroll() {
    const batch = appState.payrollBatches[0];
    if (!batch) {
      return '' +
        '<div class="page-header">' +
          '<div><h1>Instructor Payroll</h1><p>Monthly instructor payouts calculated from completed lessons and payout agreements.</p></div>' +
          '<button class="btn primary" onclick="recalculatePayroll()">↻ Calculate Payroll</button>' +
        '</div>' +
        '<div class="card"><div class="empty-state">No payroll batches calculated yet. Add instructors and completed lessons, then click "Calculate Payroll".</div></div>';
    }
    const gross = batch.items.reduce((s, x) => s + x.gross + x.bonus, 0);
    const ded = batch.items.reduce((s, x) => s + x.deductions, 0);
    const net = batch.items.reduce((s, x) => s + x.net, 0);
    return '' +
      '<div class="page-header">' +
        '<div><h1>Instructor Payroll</h1><p>Monthly instructor payouts calculated from completed lessons and payout agreements.</p></div>' +
        '<div class="toolbar">' +
          '<button class="btn" onclick="recalculatePayroll()">↻ Calculate Payroll</button>' +
          (batch.status !== 'PAID' ? '<button class="btn primary" onclick="advancePayrollStatus()">' + (batch.status === 'CALCULATED' ? 'Approve Batch' : 'Mark Paid') + '</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="card"><div class="kpi-label">Batch Period</div><div class="kpi-value" style="font-size:1.15rem;">' + esc(batch.period) + '</div><div class="sub">Batch: ' + esc(batch.batchNumber) + '</div></div>' +
        '<div class="card"><div class="kpi-label">Total Net Payable</div><div class="kpi-value text-success">' + fmtINR(net) + '</div><div class="sub">Gross: ' + fmtINR(gross) + ' • Deductions: ' + fmtINR(ded) + '</div></div>' +
        '<div class="card"><div class="kpi-label">Batch Status</div><div style="margin-top:6px;"><span class="pill ' + (batch.status === 'PAID' ? 'success' : 'info') + '">' + fmtEnum(batch.status) + '</span></div></div>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr><th>Instructor</th><th>Completed Lessons</th><th>Rate</th><th>Bonus</th><th>Fine Deductions</th><th>Net Payable</th><th>Payslip</th></tr></thead><tbody>' +
      batch.items.map((it) => {
        const inst = getInstructor(it.instructorId);
        return '<tr class="clickable" onclick="openPayslipModal(\\'' + it.instructorId + '\\')">' +
          '<td><strong>' + esc(inst ? inst.fullName : it.instructorId) + '</strong></td>' +
          '<td class="tabular">' + it.lessons + '</td>' +
          '<td class="tabular">' + fmtINR(it.rate) + '</td>' +
          '<td class="tabular">' + fmtINR(it.bonus) + '</td>' +
          '<td class="tabular text-danger">' + fmtINR(it.deductions) + '</td>' +
          '<td class="tabular"><strong>' + fmtINR(it.net) + '</strong></td>' +
          '<td><button class="btn btn-sm" onclick="event.stopPropagation();openPayslipModal(\\'' + it.instructorId + '\\')">View Payslip</button></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div></div>';
  }
`;
//# sourceMappingURL=views-admin.js.map