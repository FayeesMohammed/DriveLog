export const PORTAL_VIEWS_SCRIPT = `
  // ==================== OFFICE PORTAL OVERVIEW ====================
  function renderOfficeDashboard() {
    const activeEnq = appState.enquiries.filter((e) => e.status !== 'CONVERTED' && e.status !== 'LOST').length;
    const todayLessons = appState.bookings.filter((b) => isIsoInIstPeriod(b.startAtUtc, 'DAY')).length;
    const pendingVerify = appState.invoices.filter((i) => i.status === 'VERIFICATION_PENDING').length;
    const breakdowns = appState.vehicles.filter((v) => v.status === 'BREAKDOWN').length;
    const activeSos = (appState.sosAlerts || []).filter((s) => !s.resolved);
    const sosBanner = activeSos.length ? activeSos.map((s) =>
      '<div class="alert-box danger" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-width:2px;">' +
        '<div><strong>🚨 URGENT SOS ALERT:</strong> ' + esc(s.triggeredBy) + ' (' + fmtEnum(s.role) + ') — ' + fmtEnum(s.type) +
          (s.note ? ' • ' + esc(s.note) : '') +
          '<div class="sub tabular" style="color:#991B1B;">Time: ' + fmtIST(s.createdAt) +
          (s.lat ? ' • Location: <a href="https://www.openstreetmap.org/?mlat=' + s.lat + '&mlon=' + s.lng + '#map=16/' + s.lat + '/' + s.lng + '" target="_blank" rel="noopener noreferrer">' + s.lat.toFixed(4) + ', ' + s.lng.toFixed(4) + ' ↗</a>' : '') +
          '</div></div>' +
        '<button class="btn btn-sm danger" onclick="resolveSosAlert(\\'' + s.id + '\\')">✓ Mark Resolved</button>' +
      '</div>'
    ).join('') : '';

    return sosBanner + '' +
      '<div class="page-header">' +
        '<div><h1>Office Operations Desk</h1><p>Front-desk intake, learner/instructor records, scheduling, fleet & fee collection • Asia/Kolkata (IST)</p></div>' +
        '<div class="toolbar">' +
          '<button class="btn primary" onclick="openEnquiryModal()">+ New Enquiry</button>' +
          '<button class="btn" onclick="openAddLearnerModal()">+ Add Learner</button>' +
          '<button class="btn" onclick="openBookingModal()">+ Book Lesson</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-4">' +
        '<div class="card interactive" onclick="navigate(\\'enquiries\\')"><div class="kpi-label">Active Enquiries</div><div class="kpi-value">' + activeEnq + '</div><div class="sub">Ready for follow-up / trial</div></div>' +
        '<div class="card interactive" onclick="navigate(\\'scheduling\\')"><div class="kpi-label">Today\\'s Lessons (IST)</div><div class="kpi-value">' + todayLessons + '</div><div class="sub">Total scheduled: ' + appState.bookings.length + '</div></div>' +
        '<div class="card interactive" onclick="appState.financeTab=\\'VERIFICATIONS\\';navigate(\\'finance\\')"><div class="kpi-label">UPI Proofs to Verify</div><div class="kpi-value ' + (pendingVerify > 0 ? 'text-warning' : 'text-success') + '">' + pendingVerify + '</div><div class="sub">Fee collection queue</div></div>' +
        '<div class="card interactive" onclick="navigate(\\'fleet\\')"><div class="kpi-label">Fleet Alerts</div><div class="kpi-value ' + (breakdowns > 0 ? 'text-danger' : 'text-success') + '">' + breakdowns + '</div><div class="sub">' + (breakdowns > 0 ? 'Vehicle breakdown active' : 'All vehicles operational') + '</div></div>' +
      '</div>';
  }

  // ==================== INSTRUCTOR WORKSPACE ====================
  function renderInstructorDashboard() {
    const inst = getInstructor(appState.activeInstructorId) || { id: appState.activeInstructorId || 'inst-self', fullName: (window.__authUser && window.__authUser.full_name) || 'Instructor', status: 'ACTIVE' };
    const myBookings = appState.bookings.filter((b) => b.instructorId === inst.id);
    const nextBkg = myBookings.find((b) => b.status === 'CONFIRMED');
    const nextLearner = nextBkg ? getLearner(nextBkg.learnerId) : null;
    const nextVeh = nextBkg ? getVehicle(nextBkg.vehicleId) : null;
    const assignedLearners = appState.learners.filter((l) => l.instructorId === inst.id);
    const batch = appState.payrollBatches[0];
    const myPay = batch ? batch.items.find((x) => x.instructorId === inst.id) : null;
    const unread = getUnreadCountForRole('INSTRUCTOR');

    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Welcome, ' + esc(inst.fullName) + '</h1><p>Today\\'s schedule, assigned learners, vehicle status, and earnings.</p></div>' +
        '<div class="toolbar">' +
          '<button class="btn" onclick="openInstructorLeaveModal()">📅 Request Leave / Mark Absent</button>' +
          '<button class="btn danger" onclick="openBreakdownQuickModal()">⚠ Report Breakdown</button>' +
          '<button class="btn primary" onclick="navigate(\\'scheduling\\')">My Lesson Schedule</button>' +
        '</div>' +
      '</div>' +
      (nextBkg ? '<div class="card" style="border-left:4px solid var(--primary);background:linear-gradient(90deg,#F0F9FF,#FFFFFF);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
          '<div>' +
            '<div class="portal-tag" style="color:var(--primary);">Next Upcoming Lesson</div>' +
            '<h2 style="margin:2px 0 4px;">' + esc(nextLearner ? nextLearner.fullName : 'Learner') + ' — ' + fmtEnum(nextBkg.bookingType) + '</h2>' +
            '<div class="sub tabular">🕒 ' + fmtIST(nextBkg.startAtUtc) + ' • 🚗 ' + esc(nextVeh ? nextVeh.registrationNumber + ' (' + nextVeh.make + ' ' + nextVeh.model + ')' : '—') + '</div>' +
          '</div>' +
          '<div style="display:flex;gap:8px;">' +
            '<button class="btn primary" onclick="openLessonAssessmentModal(\\'' + nextBkg.id + '\\')">Start / Complete Lesson</button>' +
          '</div>' +
        '</div>' +
      '</div>' : '') +
      '<div class="grid-4">' +
        '<div class="card interactive" onclick="navigate(\\'scheduling\\')"><div class="kpi-label">Scheduled Lessons</div><div class="kpi-value">' + myBookings.filter((b) => b.status === 'CONFIRMED').length + '</div><div class="sub">Total in calendar: ' + myBookings.length + '</div></div>' +
        '<div class="card interactive" onclick="navigate(\\'students\\')"><div class="kpi-label">My Assigned Learners</div><div class="kpi-value">' + assignedLearners.length + '</div><div class="sub">Active training roster</div></div>' +
        '<div class="card interactive" onclick="navigate(\\'payroll\\')"><div class="kpi-label">Latest Payroll Net</div><div class="kpi-value text-success">' + fmtINR(myPay ? myPay.net : 0) + '</div><div class="sub">Batch: ' + esc(batch.batchNumber) + '</div></div>' +
        '<div class="card interactive" onclick="navigate(\\'notifications\\')"><div class="kpi-label">Unread Alerts</div><div class="kpi-value">' + unread + '</div><div class="sub">Operational & test updates</div></div>' +
      '</div>';
  }

  function renderInstructorSchedule() {
    const instId = appState.activeInstructorId;
    const allMine = appState.bookings.filter((b) => b.instructorId === instId);
    const myBookings = appState.calView === 'LIST' || appState.calView === 'ALL'
      ? allMine
      : allMine.filter((b) => isIsoInIstPeriod(b.startAtUtc, appState.calView));
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>My Lesson Schedule</h1><p>All upcoming and completed sessions in Asia/Kolkata (IST).</p></div>' +
        '<div class="toolbar">' +
          ['DAY', 'WEEK', 'MONTH', 'ALL'].map((v) => '<button class="btn ' + (appState.calView === v ? 'active' : '') + '" onclick="appState.calView=\\'' + v + '\\';renderPage()">' + fmtEnum(v) + '</button>').join('') +
          '<button class="btn" onclick="openInstructorLeaveModal()">📅 Request Leave / Mark Absent</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        (myBookings.length ? '<div class="cal-grid">' + myBookings.map((b) => {
          const l = getLearner(b.learnerId);
          const v = getVehicle(b.vehicleId);
          const tone = b.status === 'COMPLETED' ? 'success' : b.status === 'CANCELLED' || b.status === 'DISRUPTED' ? 'danger' : 'info';
          return '<div class="cal-slot">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;"><span class="pill ' + tone + '">' + fmtEnum(b.status) + '</span><span class="sub">' + fmtEnum(b.bookingType) + '</span></div>' +
            '<strong>' + esc(l ? l.fullName : 'Learner') + '</strong>' +
            '<div class="sub tabular">🕒 ' + fmtIST(b.startAtUtc) + '</div>' +
            '<div class="sub">🚗 ' + esc(v ? v.registrationNumber : '—') + '</div>' +
            (b.notes ? '<div class="sub" style="font-style:italic;">' + esc(b.notes) + '</div>' : '') +
            '<div class="cal-slot-foot">' +
              (b.status === 'CONFIRMED'
                ? '<button class="btn btn-sm primary" onclick="openLessonAssessmentModal(\\'' + b.id + '\\')">Complete Lesson</button><button class="btn btn-sm danger" onclick="cancelBookingById(\\'' + b.id + '\\')">Cancel</button>'
                : '<span class="sub">Recorded</span>') +
            '</div>' +
          '</div>';
        }).join('') + '</div>' : '<div class="empty-state">No lessons scheduled for ' + fmtEnum(appState.calView) + '.</div>') +
      '</div>';
  }

  function renderInstructorLearners() {
    const instId = appState.activeInstructorId;
    const rows = appState.learners.filter((l) => l.instructorId === instId);
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>My Assigned Learners</h1><p>Track lesson progress, skill averages, licence stage, and mock test readiness.</p></div>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr><th>Learner</th><th>Course Progress</th><th>Skill Avg</th><th>Licence Stage</th><th>Mock Readiness</th></tr></thead><tbody>' +
      rows.map((l) => {
        const pct = Math.round((l.lessonsCompleted / Math.max(1, l.lessonsTotal)) * 100);
        const avg = ((l.skills.clutch + l.skills.steering + l.skills.braking + l.skills.lane + l.skills.parking) / 5).toFixed(1);
        return '<tr class="clickable" onclick="openDrawer(\\'LEARNER\\', \\'' + l.id + '\\')">' +
          '<td><strong>' + esc(l.fullName) + '</strong><div class="sub tabular">' + esc(l.phone) + '</div></td>' +
          '<td style="min-width:170px;"><div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:4px;"><span>' + l.lessonsCompleted + '/' + l.lessonsTotal + '</span><span>' + pct + '%</span></div><div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div></td>' +
          '<td class="tabular"><strong>' + avg + ' / 5.0</strong></td>' +
          '<td><span class="pill ' + (l.licenceStage === 'COMPLETED' ? 'success' : 'warning') + '">' + fmtEnum(l.licenceStage) + '</span></td>' +
          '<td class="tabular"><strong>' + l.mockReadiness + '%</strong></td>' +
        '</tr>';
      }).join('') +
      '</tbody></table></div></div>';
  }

  function renderInstructorVehicles() {
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Assigned Vehicles</h1><p>Inspect vehicle status, log fuel expenses, or report a breakdown immediately.</p></div>' +
      '</div>' +
      '<div class="grid-2">' +
      appState.vehicles.map((v) => '' +
        '<div class="card">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<div><strong style="font-size:1.02rem;">' + esc(v.registrationNumber) + '</strong><div class="sub">' + esc(v.make + ' ' + v.model) + ' (' + v.year + ')</div></div>' +
            '<span class="pill ' + (v.status === 'ACTIVE' ? 'success' : 'danger') + '">' + fmtEnum(v.status) + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
            '<span class="pill info">' + fmtEnum(v.transmission) + '</span>' +
            (v.hasDualControl ? '<span class="pill indigo">Dual Control</span>' : '') +
            '<span class="pill">Odometer: ' + v.odometerKm.toLocaleString('en-IN') + ' km</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn btn-sm" onclick="quickFuelLog(\\'' + v.id + '\\')">+ Log Fuel Expense</button>' +
            (v.status === 'ACTIVE'
              ? '<button class="btn btn-sm danger" onclick="reportVehicleBreakdown(\\'' + v.id + '\\')">⚠ Report Breakdown / Tyre Puncture</button>'
              : '<button class="btn btn-sm success" onclick="markVehicleActive(\\'' + v.id + '\\')">Mark Cleared & Active</button>') +
          '</div>' +
        '</div>'
      ).join('') +
      '</div>';
  }

  function renderInstructorPayslips() {
    const instId = appState.activeInstructorId;
    const batch = appState.payrollBatches[0];
    const item = batch ? (batch.items.find((x) => x.instructorId === instId) || batch.items[0]) : null;
    if (!batch || !item) {
      return '<div class="page-header"><div><h1>My Payslips</h1><p>Monthly payout statements based on completed driving lessons.</p></div></div>' +
        '<div class="card"><div class="empty-state">No payslips generated yet.</div></div>';
    }
    return '' +
      '<div class="page-header"><div><h1>My Payslips</h1><p>Monthly payout statements based on completed driving lessons.</p></div></div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr><th>Batch</th><th>Period</th><th>Lessons</th><th>Rate</th><th>Bonus</th><th>Deductions</th><th>Net Payable</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      '<tr>' +
        '<td class="tabular"><strong>' + esc(batch.batchNumber) + '</strong></td>' +
        '<td>' + esc(batch.period) + '</td>' +
        '<td class="tabular">' + item.lessons + '</td>' +
        '<td class="tabular">' + fmtINR(item.rate) + '</td>' +
        '<td class="tabular">' + fmtINR(item.bonus) + '</td>' +
        '<td class="tabular text-danger">' + fmtINR(item.deductions) + '</td>' +
        '<td class="tabular"><strong>' + fmtINR(item.net) + '</strong></td>' +
        '<td><span class="pill ' + (batch.status === 'PAID' ? 'success' : 'info') + '">' + fmtEnum(batch.status) + '</span></td>' +
        '<td><button class="btn btn-sm" onclick="openPayslipModal(\\'' + instId + '\\')">View Payslip</button></td>' +
      '</tr>' +
      '</tbody></table></div></div>';
  }

  // ==================== LEARNER PORTAL ====================
  function renderLearnerDashboard() {
    const stu = getLearner(appState.activeLearnerId) || {
      id: appState.activeLearnerId || 'stu-self',
      fullName: (window.__authUser && window.__authUser.full_name) || 'Learner',
      lessonsCompleted: 0,
      lessonsTotal: 0,
      existingLicenceStatus: 'NONE',
      licenceStage: 'ENQUIRY_ADMISSION',
      llNumber: '',
      dlNumber: '',
      mockReadiness: 0,
      skills: { clutch: 0, steering: 0, braking: 0, lane: 0, parking: 0 },
    };
    const myBookings = appState.bookings.filter((b) => b.learnerId === stu.id);
    const nextBkg = myBookings.find((b) => b.status === 'CONFIRMED');
    const myInvoices = appState.invoices.filter((i) => i.learnerId === stu.id);
    const unpaidCount = myInvoices.filter((i) => i.status === 'UNPAID' || i.status === 'REJECTED').length;
    const pendingVerifyCount = myInvoices.filter((i) => i.status === 'VERIFICATION_PENDING').length;
    const pct = stu.lessonsTotal > 0 ? Math.round((stu.lessonsCompleted / stu.lessonsTotal) * 100) : 0;
    const curIdx = Math.max(0, LICENCE_STAGES.findIndex((s) => s.key === stu.licenceStage));

    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Welcome, ' + esc(stu.fullName) + '</h1><p>Track your driving progress, upcoming lessons, RTO mock tests, and fee receipts.</p></div>' +
        '<div class="toolbar">' +
          '<button class="btn" onclick="openAiCoach()">🤖 AI Driving Coach</button>' +
          '<button class="btn" onclick="navigate(\\'mocktest\\')">📝 Practice RTO Mock Test</button>' +
          '<button class="btn primary" onclick="openBookingModal()">+ Self-Book Lesson</button>' +
        '</div>' +
      '</div>' +

      '<div class="grid-4">' +
        '<div class="card interactive" onclick="navigate(\\'courses\\')">' +
          '<div class="kpi-label"><span>Course Progress</span><span class="pill info">' + pct + '%</span></div>' +
          '<div class="kpi-value">' + stu.lessonsCompleted + ' / ' + stu.lessonsTotal + '</div>' +
          '<div class="progress-track" style="margin-top:6px;"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '</div>' +
        '<div class="card interactive" onclick="navigate(\\'scheduling\\')">' +
          '<div class="kpi-label"><span>Next Upcoming Lesson</span></div>' +
          '<div class="kpi-value" style="font-size:1.05rem;">' + (nextBkg ? fmtIST(nextBkg.startAtUtc) : 'No upcoming slot') + '</div>' +
          '<div class="sub">' + (nextBkg ? fmtEnum(nextBkg.bookingType) : 'Click to self-book a lesson') + '</div>' +
          (nextBkg ? '<button class="btn btn-sm danger" style="margin-top:8px;" onclick="event.stopPropagation();openCancelBookingModal(\\'' + nextBkg.id + '\\')">Cancel Booking</button>' : '') +
        '</div>' +
        '<div class="card">' +
          '<div class="kpi-label"><span>Licence Status</span><span class="pill success">' + fmtEnum(stu.existingLicenceStatus) + '</span></div>' +
          '<div class="kpi-value" style="font-size:1.1rem;">' + esc(stu.dlNumber || stu.llNumber || 'In Progress') + '</div>' +
          '<div class="sub">' + fmtEnum(stu.licenceStage) + '</div>' +
        '</div>' +
        '<div class="card interactive" onclick="navigate(\\'finance\\')">' +
          '<div class="kpi-label"><span>Fees & Invoices</span></div>' +
          '<div class="kpi-value ' + (unpaidCount > 0 ? 'text-warning' : 'text-success') + '">' +
            (unpaidCount > 0 ? unpaidCount + ' Unpaid' : pendingVerifyCount > 0 ? 'Verifying UPI' : 'All Paid') +
          '</div>' +
          '<div class="sub">' + (unpaidCount > 0 ? 'Click to pay via GPay / UPI' : 'GST receipts ready') + '</div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>7-Stage Licence Lifecycle Progress</h2><span class="pill ' + (stu.licenceStage === 'COMPLETED' ? 'success' : 'info') + '">' + fmtEnum(stu.licenceStage) + '</span></div>' +
        '<div class="stepper">' +
          LICENCE_STAGES.map((st, idx) => {
            const cls = idx < curIdx ? 'done' : idx === curIdx ? 'current' : '';
            return '<div class="step-node ' + cls + '"><div class="step-dot">' + (idx < curIdx ? '✓' : idx + 1) + '</div><div class="step-label">' + st.label + '</div></div>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>Driving Skill Progress</h2><span class="sub">Updated by your instructor after each lesson</span></div>' +
        '<div class="grid-auto">' +
          [
            { label: 'Clutch Control', val: stu.skills.clutch },
            { label: 'Steering & Turns', val: stu.skills.steering },
            { label: 'Braking & Distance', val: stu.skills.braking },
            { label: 'Lane Discipline', val: stu.skills.lane },
            { label: 'Parallel & Reverse Parking', val: stu.skills.parking },
          ].map((sk) => {
            const pctSk = Math.round((sk.val / 5) * 100);
            return '<div style="padding:10px 12px;border:1px solid var(--border);border-radius:8px;">' +
              '<div style="display:flex;justify-content:space-between;font-size:0.82rem;margin-bottom:6px;"><span>' + sk.label + '</span><strong class="tabular">' + sk.val.toFixed(1) + ' / 5.0</strong></div>' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pctSk + '%"></div></div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  function renderLearnerBookings() {
    const stu = getLearner(appState.activeLearnerId) || { id: appState.activeLearnerId || 'stu-self' };
    const allMine = appState.bookings.filter((b) => b.learnerId === stu.id);
    const myBookings = appState.calView === 'LIST' || appState.calView === 'ALL'
      ? allMine
      : allMine.filter((b) => isIsoInIstPeriod(b.startAtUtc, appState.calView));
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>My Bookings & Self-Book</h1><p>Book available driving slots in IST or manage upcoming lessons.</p></div>' +
        '<div class="toolbar">' +
          ['DAY', 'WEEK', 'MONTH', 'ALL'].map((v) => '<button class="btn ' + (appState.calView === v ? 'active' : '') + '" onclick="appState.calView=\\'' + v + '\\';renderPage()">' + fmtEnum(v) + '</button>').join('') +
          '<button class="btn primary" onclick="openBookingModal()">+ Self-Book Lesson</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        (myBookings.length ? '<div class="cal-grid">' + myBookings.map((b) => {
          const i = getInstructor(b.instructorId);
          const v = getVehicle(b.vehicleId);
          const tone = b.status === 'COMPLETED' ? 'success' : b.status === 'CANCELLED' || b.status === 'DISRUPTED' ? 'danger' : 'info';
          return '<div class="cal-slot">' +
            '<div style="display:flex;justify-content:space-between;"><span class="pill ' + tone + '">' + fmtEnum(b.status) + '</span><span class="sub">' + fmtEnum(b.bookingType) + '</span></div>' +
            '<strong class="tabular">' + fmtIST(b.startAtUtc) + '</strong>' +
            '<div class="sub">🧑‍🏫 ' + esc(i ? i.fullName : '—') + ' • 🚗 ' + esc(v ? v.registrationNumber : '—') + '</div>' +
            (b.pickupRequired ? '<div class="sub">📍 Pickup: ' + esc(b.pickupAddress || 'Enabled') + '</div>' : '') +
            '<div class="cal-slot-foot">' +
              (b.status === 'CONFIRMED' ? '<button class="btn btn-sm danger" onclick="openCancelBookingModal(\\'' + b.id + '\\')">Cancel Booking</button>' : '<span class="sub">' + fmtEnum(b.status) + '</span>') +
            '</div>' +
          '</div>';
        }).join('') + '</div>' : '<div class="empty-state">No lessons scheduled for ' + fmtEnum(appState.calView) + '.</div>') +
      '</div>';
  }

  function renderLearnerCourse() {
    const stu = getLearner(appState.activeLearnerId);
    const crs = stu ? (getCourse(stu.courseId) || appState.courses.find((c) => c.active)) : appState.courses.find((c) => c.active);
    if (!crs) {
      return '<div class="page-header"><div><h1>My Course & Fee Log</h1><p>Your enrolled package, transparent fee breakdown, and active add-on options.</p></div></div>' +
        '<div class="card"><div class="empty-state">No active courses configured yet. Please check with your driving school office.</div></div>';
    }
    const inst = stu ? getInstructor(stu.instructorId) : null;
    const addOns = appState.courses.filter((c) => c.id !== crs.id && c.active === true);
    const pct = stu && stu.lessonsTotal > 0 ? Math.round((stu.lessonsCompleted / stu.lessonsTotal) * 100) : 0;
    const gstAmt = Math.round((crs.basePrice * crs.gstPercent) / 100);
    const govtFee = crs.requiresLicenceTrack ? 1500 : 0;
    const priceLogs = (appState.coursePriceLogs || []).slice(0, 5);

    return '' +
      '<div class="page-header"><div><h1>My Course & Fee Log</h1><p>Your enrolled package, transparent fee breakdown, and active add-on options.</p></div></div>' +
      '<div class="grid-2">' +
        '<div class="card">' +
          '<span class="pill indigo">' + esc(crs.code) + '</span>' +
          '<h2 style="margin-top:8px;">' + esc(crs.name) + '</h2>' +
          '<div class="sub" style="margin-bottom:12px;">Assigned Instructor: <strong>' + esc(inst ? inst.fullName : '—') + '</strong> • Duration: ' + crs.durationMins + ' mins/lesson</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:6px;"><span>Practical Lessons Completed</span><strong class="tabular">' + stu.lessonsCompleted + ' / ' + stu.lessonsTotal + ' (' + pct + '%)</strong></div>' +
          '<div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<span class="pill success">Simulator Included</span>' +
            '<span class="pill success">Theory Prep Included</span>' +
            '<span class="pill info">Dual-Control Vehicle</span>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<h2>Course Fee & Price Log</h2>' +
          '<div style="display:flex;flex-direction:column;gap:8px;font-size:0.86rem;margin-bottom:12px;">' +
            '<div style="display:flex;justify-content:space-between;"><span>Base Course Fee</span><strong class="tabular">' + fmtINR(crs.basePrice) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;"><span>GST (' + crs.gstPercent + '%)</span><strong class="tabular">' + fmtINR(gstAmt) + '</strong></div>' +
            '<div style="display:flex;justify-content:space-between;"><span>Pass-Through RTO Govt Fees</span><strong class="tabular">' + fmtINR(govtFee) + '</strong></div>' +
            '<hr style="border:none;border-top:1px solid var(--border);width:100%;" />' +
            '<div style="display:flex;justify-content:space-between;font-size:1rem;"><strong>Total Course Payable</strong><strong class="tabular text-primary">' + fmtINR(crs.totalPrice + govtFee) + '</strong></div>' +
          '</div>' +
          (priceLogs.length ? '<div class="sub" style="margin-bottom:6px;font-weight:600;">Recent Price History</div>' +
            priceLogs.map((lg) => '<div class="sub tabular" style="padding:4px 0;border-top:1px solid var(--border);">' + esc(lg.courseCode) + ': ' + fmtINR(lg.previousTotalPrice) + ' → <strong>' + fmtINR(lg.newTotalPrice) + '</strong> (' + fmtDateIST(lg.updatedAt) + ')</div>').join('') : '') +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Available Active Add-Ons & Extra Lessons</h2>' +
        '<div class="grid-3">' +
          addOns.map((a) => '' +
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border);border-radius:8px;">' +
              '<div><strong>' + esc(a.name) + '</strong><div class="sub">' + a.lessonCount + ' lesson(s) • ' + fmtINR(a.totalPrice) + ' incl. GST</div></div>' +
              '<button class="btn btn-sm primary" onclick="requestAddOnInvoice(\\'' + a.id + '\\')">Request</button>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</div>';
  }

  let mockQuizState = {
    lang: 'en',
    answers: {},
    submitted: false,
    score: 0,
    batch: MOCK_TEST_QUESTIONS.slice(0, 25),
  };

  function renderLearnerMockHub() {
    const stu = getLearner(appState.activeLearnerId);
    const myAttempts = stu ? appState.mockAttempts.filter((a) => a.learnerId === stu.id) : [];
    const bestPct = myAttempts.length ? Math.max(...myAttempts.map((a) => a.percent)) : (stu ? stu.mockReadiness : 0);
    const lang = mockQuizState.lang;
    const questions = mockQuizState.batch;

    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>LL Study Hub & RTO Mock Test (' + questions.length + ' Questions)</h1><p>Interactive road sign guides and multilingual RTO mock test (English, Malayalam, Hindi).</p></div>' +
        '<div class="toolbar">' +
          '<span class="pill ' + (bestPct >= 80 ? 'success' : 'warning') + '">Readiness: ' + bestPct + '% (' + (bestPct >= 80 ? 'Ready for Official Test' : 'Keep Practising') + ')</span>' +
          '<select class="select-input" onchange="mockQuizState.lang=this.value;renderPage()" aria-label="Mock test language">' +
            '<option value="en" ' + (lang === 'en' ? 'selected' : '') + '>Language: English</option>' +
            '<option value="ml" ' + (lang === 'ml' ? 'selected' : '') + '>Language: മലയാളം (Malayalam)</option>' +
            '<option value="hi" ' + (lang === 'hi' ? 'selected' : '') + '>Language: हिन्दी (Hindi)</option>' +
          '</select>' +
        '</div>' +
      '</div>' +

      '<div class="card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;background:linear-gradient(90deg,#EFF6FF,#FFFFFF);">' +
        '<div><strong>Official Study Reference & Test Guide</strong><div class="sub">Access official Parivahan Sarathi mock banks & road safety manuals, or review our Practical Test Do\\'s & Don\\'ts.</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<a class="btn btn-sm primary" href="https://sarathi.parivahan.gov.in" target="_blank" rel="noopener noreferrer">🌐 Open Parivahan Sarathi ↗</a>' +
          '<button class="btn btn-sm" onclick="navigate(\\'testguide\\')">📋 Open Test Guide & Do\\'s / Don\\'ts</button>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head"><h2>LL Study Cards (Road Signs, Traffic Rules & Hand Signals)</h2></div>' +
        '<div class="grid-3">' +
          STUDY_CARDS.map((c) => '' +
            '<div style="padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--surface-subtle);">' +
              '<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><span class="sub">' + esc(c.category) + '</span><span class="pill info">' + esc(c.badge) + '</span></div>' +
              '<strong style="display:block;margin-bottom:4px;">' + esc(c.title) + '</strong>' +
              '<div class="sub">' + esc(c.rule) + '</div>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head">' +
          '<h2>Timed RTO Mock Test (' + (lang === 'ml' ? 'Malayalam' : lang === 'hi' ? 'Hindi' : 'English') + ')</h2>' +
          '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">' +
            renderDriveFlowCarLoader({ mode: 'determinate', size: 'sm', surface: 'white', progress: Math.round((Object.keys(mockQuizState.answers).length / Math.max(1, questions.length)) * 100), label: Object.keys(mockQuizState.answers).length + ' / ' + questions.length + ' answered' }) +
            '<button class="btn btn-sm" onclick="resetMockQuiz()">↻ Reset / Start New Test</button>' +
          '</div>' +
        '</div>' +
        questions.map((q, qi) => {
          const loc = q[lang] || q.en;
          const chosen = mockQuizState.answers[q.id];
          return '<div style="padding:14px 0;border-bottom:1px solid var(--border);">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;">' +
              '<div style="display:flex;align-items:center;gap:12px;">' +
                renderRoadSignSvg(q.signKey) +
                '<strong>Q' + (qi + 1) + '. ' + esc(loc.question) + '</strong>' +
              '</div>' +
              '<button class="btn btn-sm" onclick="speakQuestion(\\'' + q.id + '\\')" title="Read Aloud">🔊 Listen</button>' +
            '</div>' +
            '<div class="grid-2" style="gap:8px;">' +
              loc.options.map((opt, oi) => {
                const isSel = chosen === oi;
                let extraStyle = '';
                if (mockQuizState.submitted) {
                  if (oi === q.correctIndex) extraStyle = 'background:var(--success-bg);border-color:var(--success);color:#065F46;font-weight:600;';
                  else if (isSel && oi !== q.correctIndex) extraStyle = 'background:var(--danger-bg);border-color:var(--danger);color:#991B1B;';
                } else if (isSel) {
                  extraStyle = 'background:var(--primary-soft);border-color:var(--primary);font-weight:600;';
                }
                return '<button type="button" class="btn" style="justify-content:flex-start;height:auto;padding:9px 12px;white-space:normal;text-align:left;' + extraStyle + '" onclick="selectMockAnswer(\\'' + q.id + '\\',' + oi + ')">' +
                  String.fromCharCode(65 + oi) + '. ' + esc(opt) +
                '</button>';
              }).join('') +
            '</div>' +
            (mockQuizState.submitted ? '<div class="alert-box ' + (chosen === q.correctIndex ? 'success' : 'warning') + '" style="margin-top:8px;">' + esc(loc.explanation) + '</div>' : '') +
          '</div>';
        }).join('') +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">' +
          (mockQuizState.submitted
            ? '<div><strong>Score: ' + mockQuizState.score + ' / ' + questions.length + ' (' + Math.round((mockQuizState.score / questions.length) * 100) + '%)</strong></div>'
            : '<div class="sub">Select answers above and submit to score your attempt.</div>') +
          (!mockQuizState.submitted ? '<button class="btn primary" onclick="submitMockQuiz()">Submit Mock Test</button>' : '') +
        '</div>' +
      '</div>';
  }

  function renderLearnerFinance() {
    const stu = getLearner(appState.activeLearnerId);
    const myInvoices = appState.invoices.filter((i) => i.learnerId === stu.id);
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>My Fees, Payments & Receipts</h1><p>View GST-compliant fee breakdowns, pay via GPay / UPI QR, and download receipts.</p></div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:16px;">' +
        myInvoices.map((i) => {
          const tone = i.status === 'PAID' ? 'success' : i.status === 'VERIFICATION_PENDING' ? 'warning' : i.status === 'REJECTED' ? 'danger' : 'info';
          return '<div class="card">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:12px;">' +
              '<div>' +
                '<div style="display:flex;align-items:center;gap:8px;"><strong style="font-size:1.05rem;" class="tabular">' + esc(i.invoiceNumber) + '</strong><span class="pill ' + tone + '">' + fmtEnum(i.status) + '</span></div>' +
                '<div class="sub">' + esc(i.title) + ' • Issued ' + fmtIST(i.issuedAt) + '</div>' +
              '</div>' +
              '<div style="text-align:right;">' +
                '<div class="sub">Grand Total</div>' +
                '<div style="font-size:1.35rem;font-weight:700;" class="tabular">' + fmtINR(i.grandTotal) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="grid-3" style="margin-bottom:12px;">' +
              '<div class="alert-box">Section A — School Fees: <strong class="tabular">' + fmtINR(i.schoolFeesSubtotal) + '</strong></div>' +
              '<div class="alert-box">18% GST Tax: <strong class="tabular">' + fmtINR(i.gstAmount) + '</strong></div>' +
              '<div class="alert-box">Section B — Govt Fees (Pass-Through): <strong class="tabular">' + fmtINR(i.govtFees) + '</strong></div>' +
            '</div>' +
            (i.status === 'VERIFICATION_PENDING' ? '<div class="alert-box warning" style="margin-bottom:12px;">⏳ <strong>Payment Proof Submitted:</strong> ' + esc(i.paymentMethod) + ' • UTR: <strong class="tabular">' + esc(i.utrNumber) + '</strong>. Awaiting school verification.</div>' : '') +
            (i.status === 'REJECTED' ? '<div class="alert-box danger" style="margin-bottom:12px;">⚠ <strong>Payment Proof Rejected:</strong> ' + esc(i.rejectionReason || 'Please verify UTR and resubmit.') + '</div>' : '') +
            '<div style="display:flex;justify-content:flex-end;gap:8px;">' +
              ((i.status === 'UNPAID' || i.status === 'REJECTED')
                ? '<button class="btn primary" onclick="openUpiCheckoutModal(\\'' + i.id + '\\')">📱 Pay Now via GPay / UPI</button>'
                : i.status === 'PAID'
                ? '<button class="btn" onclick="openReceiptModal(\\'' + i.id + '\\')">🧾 View / Print GST Receipt</button>'
                : '') +
            '</div>' +
          '</div>';
        }).join('') +
      '</div>';
  }

  // ==================== LEARNER DOCUMENTS & PROFILE ====================
  function renderLearnerDocumentsPage() {
    const stu = getLearner(appState.activeLearnerId);
    if (!stu) {
      return '<div class="page-header"><div><h1>Documents & Verification</h1><p>Upload your verification documents for school office review.</p></div></div>' +
        '<div class="card"><div class="empty-state">Learner profile not linked yet.</div></div>';
    }
    const docs = stu.documents || [];
    return '' +
      '<div class="page-header">' +
        '<div><h1>Documents & Profile</h1><p>Upload ID/Address proof, Passport Photo, or existing licence documents for verification.</p></div>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Profile Summary</h2>' +
        '<div class="grid-3">' +
          '<div><div class="sub">Full Name</div><strong>' + esc(stu.fullName) + '</strong></div>' +
          '<div><div class="sub">Training Choice</div><strong>' + fmtEnum(stu.vehicleChoice || 'CAR_ONLY') + '</strong></div>' +
          '<div><div class="sub">Licence Status</div><strong>' + fmtEnum(stu.existingLicenceStatus || 'NONE') + '</strong></div>' +
        '</div>' +
        (stu.address ? '<div class="sub" style="margin-top:8px;">Address: ' + esc(stu.address) + '</div>' : '') +
      '</div>' +
      '<div class="card">' +
        '<h2>Verification Documents</h2>' +
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
          docs.map((d, idx) => {
            const tone = d.status === 'VERIFIED' ? 'success' : d.status === 'REJECTED' ? 'danger' : 'warning';
            const statusLabel = d.status === 'VERIFIED' ? 'Verified' : d.status === 'REJECTED' ? 'Rejected (Re-upload)' : 'Pending Verification';
            return '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;padding:12px;border:1px solid var(--border);border-radius:8px;">' +
              '<div>' +
                '<div style="display:flex;align-items:center;gap:8px;"><strong>' + esc(d.name) + '</strong><span class="pill ' + tone + '">' + statusLabel + '</span></div>' +
                (d.rejectionReason ? '<div class="sub text-danger" style="margin-top:3px;">Reason: ' + esc(d.rejectionReason) + '</div>' : '') +
                (d.fileName ? '<div class="sub" style="margin-top:2px;">File: ' + esc(d.fileName) + '</div>' : '<div class="sub" style="margin-top:2px;">No file uploaded yet</div>') +
              '</div>' +
              '<div style="display:flex;gap:8px;align-items:center;">' +
                (d.dataUrl ? '<button class="btn btn-sm" onclick="previewLearnerDoc(\\'' + stu.id + '\\',' + idx + ')">Preview</button>' : '') +
                '<label class="btn btn-sm primary" style="cursor:pointer;">' + (d.dataUrl ? 'Re-upload' : 'Upload File') +
                  '<input type="file" accept="image/png,image/jpeg,application/pdf" style="display:none;" onchange="uploadLearnerDocumentFile(event, \\'' + stu.id + '\\',' + idx + ')" />' +
                '</label>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
  }

  // ==================== TEST GUIDE & DO'S / DON'TS ====================
  function renderTestGuidePage() {
    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Driving Test Guide & Do\\'s / Don\\'ts</h1><p>Everything you need to pass your official RTO Driving Licence practical test on the first attempt.</p></div>' +
        '<button class="btn primary" onclick="openAiCoach()">🤖 Ask AI Driving Coach</button>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Pre-Test Document & Vehicle Checklist</h2>' +
        '<div class="grid-2">' +
          TEST_GUIDE_DATA.checklist.map((item) => '<div class="alert-box info"><strong>✓ ' + esc(item.title) + '</strong><div class="sub" style="margin-top:3px;">' + esc(item.note) + '</div></div>').join('') +
        '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="card" style="border-top:3px solid var(--success);">' +
          '<h2 class="text-success">✓ What You MUST DO (Do\\'s)</h2>' +
          '<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:0.86rem;">' +
            TEST_GUIDE_DATA.dos.map((d) => '<li>' + esc(d) + '</li>').join('') +
          '</ul>' +
        '</div>' +
        '<div class="card" style="border-top:3px solid var(--danger);">' +
          '<h2 class="text-danger">✕ What You MUST NOT DO (Instant Fail Mistakes)</h2>' +
          '<ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:0.86rem;">' +
            TEST_GUIDE_DATA.donts.map((d) => '<li>' + esc(d) + '</li>').join('') +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<h2>Practical Track Overview (Indian RTO Format)</h2>' +
        '<div class="grid-2">' +
          TEST_GUIDE_DATA.tracks.map((t) => '<div style="padding:12px;border:1px solid var(--border);border-radius:8px;"><strong>' + esc(t.name) + '</strong><div class="sub" style="margin-top:4px;">' + esc(t.desc) + '</div></div>').join('') +
        '</div>' +
      '</div>';
  }

  // ==================== ACCOUNT & SECURITY (SELF-SERVICE) ====================
  function renderAccountSecurityPage() {
    const u = window.__authUser || {};
    return '' +
      '<div class="page-header"><div><h1>Account & Security</h1><p>Update your login username and password. Changes take effect immediately.</p></div></div>' +
      '<div class="card" style="max-width:520px;">' +
        '<h2>Change Username & Password</h2>' +
        '<form onsubmit="submitSelfCredentialChange(event)">' +
          '<div class="form-group"><label>Current Username</label><input class="text-input" disabled value="' + esc(u.username || '') + '" /></div>' +
          '<div class="form-group"><label>New Username *</label><input class="text-input" id="sec-new-user" required minlength="3" value="' + esc(u.username || '') + '" /></div>' +
          '<div class="form-group"><label>Current Password *</label><input class="text-input" id="sec-cur-pass" type="password" required placeholder="Enter current password" /></div>' +
          '<div class="form-group"><label>New Password (leave blank to keep current)</label><input class="text-input" id="sec-new-pass" type="password" minlength="3" placeholder="Enter new password" /></div>' +
          '<div id="sec-err" class="form-error"></div>' +
          '<button type="submit" class="btn primary" style="margin-top:8px;">Update Credentials</button>' +
        '</form>' +
      '</div>';
  }

  // ==================== LIVE GPS PICKUP & DROP TRACKING (GOOGLE MAPS + LEAFLET) ====================
  function renderGpsTrackingPage() {
    const gps = appState.gpsTracking;
    const isInstructor = appState.role === 'INSTRUCTOR';
    const isLearner = appState.role === 'LEARNER';
    const canControlTrip = isInstructor || appState.role === 'ADMIN' || appState.role === 'OFFICE';
    const distKm = (2.8 * (1 - gps.progress)).toFixed(1);
    const etaMins = Math.max(1, Math.round(12 * (1 - gps.progress)));
    const gmapsUrl = 'https://www.google.com/maps/dir/?api=1&origin=' + gps.baseLat + ',' + gps.baseLng +
      '&waypoints=' + gps.pickupLat + ',' + gps.pickupLng +
      '&destination=' + gps.dropLat + ',' + gps.dropLng + '&travelmode=driving';

    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Google Maps Pickup & Drop Live Tracking</h1><p>Real-time Google Maps route from School → Learner Pickup → Drop Point (Asia/Kolkata).</p></div>' +
        '<div class="toolbar">' +
          (canControlTrip ? '<button class="btn ' + (gps.simRunning ? 'danger' : 'primary') + '" onclick="toggleGpsSimulation()">' + (gps.simRunning ? '⏹ Stop Travel Simulation' : '▶ Start Travel Simulation') + '</button>' : '') +
          (isInstructor ? '<button class="btn ' + (gps.useLiveGps ? 'active' : '') + '" onclick="toggleBrowserGeolocation()">📍 ' + (gps.useLiveGps ? 'Using Live GPS' : 'Use My Live GPS') + '</button>' : '') +
          '<a class="btn" href="' + gmapsUrl + '" target="_blank" rel="noopener noreferrer">🗺️ Open in Google Maps ↗</a>' +
        '</div>' +
      '</div>' +
      (isLearner ? '<div class="alert-box ' + (gps.simRunning || gps.useLiveGps ? 'success' : 'info') + '">' +
        (gps.simRunning || gps.useLiveGps
          ? '🚗 <strong>Live Tracking Active:</strong> Your tutor' + (gps.startedBy ? ' (' + esc(gps.startedBy) + ')' : '') + ' has started the trip. Watch the live vehicle marker below.'
          : '⏳ <strong>Waiting for Tutor:</strong> Live tracking will begin automatically as soon as your instructor starts the travel simulation.') +
      '</div>' : '') +
      '<div class="grid-3">' +
        '<div class="card"><div class="kpi-label">Vehicle Status</div><div class="kpi-value" style="font-size:1.12rem;">' + (gps.simRunning ? 'Tutor Trip Active — En Route' : gps.useLiveGps ? 'Live Browser GPS Active' : 'Standby at School') + '</div><div class="sub tabular">Lat: ' + Number(gps.liveLat).toFixed(4) + ', Lng: ' + Number(gps.liveLng).toFixed(4) + '</div></div>' +
        '<div class="card"><div class="kpi-label">Estimated Time (ETA)</div><div class="kpi-value text-primary">' + (gps.simRunning ? etaMins + ' mins' : '—') + '</div><div class="sub tabular">Distance remaining: ' + distKm + ' km</div></div>' +
        '<div class="card"><div class="kpi-label">Learner Pickup & Drop Pins</div><div class="sub">📍 Pickup: <strong>' + esc(gps.pickupLabel) + '</strong> (' + Number(gps.pickupLat).toFixed(4) + ', ' + Number(gps.pickupLng).toFixed(4) + ')</div><div class="sub">🏁 Drop: <strong>' + esc(gps.dropLabel) + '</strong> (' + Number(gps.dropLat).toFixed(4) + ', ' + Number(gps.dropLng).toFixed(4) + ')</div></div>' +
      '</div>' +
      '<div class="card">' +
        '<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;">' +
          '<div class="form-group" style="flex:1;min-width:180px;margin:0;"><label>Pickup Point Name / Landmark</label><input class="text-input" id="gps-pickup-label" value="' + esc(gps.pickupLabel) + '" /></div>' +
          '<div class="form-group" style="flex:1;min-width:180px;margin:0;"><label>Drop Point Name / Landmark</label><input class="text-input" id="gps-drop-label" value="' + esc(gps.dropLabel) + '" /></div>' +
          '<button class="btn" onclick="setMapPinMode(\\'pickup\\')">📍 Click Map for Pickup</button>' +
          '<button class="btn" onclick="setMapPinMode(\\'drop\\')">🏁 Click Map for Drop</button>' +
          '<button class="btn primary" onclick="saveLearnerPickupDrop()">Save Pins</button>' +
        '</div>' +
        '<div id="gps-pin-hint" class="sub" style="margin-top:6px;"></div>' +
      '</div>' +
      '<div class="gps-map-frame">' +
        '<div id="leaflet-map" style="height:440px;width:100%;z-index:1;"></div>' +
        '<div class="gps-float-card">' +
          '<div style="font-size:0.68rem;text-transform:uppercase;letter-spacing:0.06em;color:#00e1ff;font-weight:600;margin-bottom:4px;">' + (gps.simRunning ? '● Live Route Active' : gps.useLiveGps ? '● Browser GPS' : '● Standby') + '</div>' +
          '<div style="font-size:0.92rem;font-weight:600;margin-bottom:4px;">' + esc(gps.pickupLabel) + ' → ' + esc(gps.dropLabel) + '</div>' +
          '<div class="tabular" style="font-size:0.78rem;color:#93A6AE;">ETA: <strong style="color:#E6ECEE;">' + (gps.simRunning ? etaMins + ' mins' : '—') + '</strong> • Remaining: <strong style="color:#E6ECEE;">' + distKm + ' km</strong></div>' +
        '</div>' +
      '</div>';
  }

  // ==================== SHARED NOTIFICATIONS ====================
  function renderNotificationsPage() {
    let rows = appState.notifications.filter((n) => n.role === appState.role);
    if (appState.notifFilter === 'UNREAD') rows = rows.filter((n) => n.readStatus === 'UNREAD');
    if (appState.notifFilter === 'URGENT') rows = rows.filter((n) => n.priority === 'URGENT');

    const pendingDocs = (stu.documents || []).filter((d) => d.status !== 'VERIFIED').length;
    return '' +
      (pendingDocs > 0 ? '<div class="alert-box warning" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><span>⏳ <strong>Verification Pending:</strong> Please upload or wait for school verification of your ' + pendingDocs + ' document(s).</span><button class="btn btn-sm" onclick="navigate(\\'documents\\')">Upload / View Documents</button></div>' : '') +
      '<div class="page-header">' +
        '<div><h1>Notification Inbox</h1><p>Real-time operational alerts, test updates, and payment confirmations.</p></div>' +
        '<div class="toolbar">' +
          ['ALL', 'UNREAD', 'URGENT'].map((f) => '<button class="btn ' + (appState.notifFilter === f ? 'active' : '') + '" onclick="appState.notifFilter=\\'' + f + '\\';renderPage()">' + fmtEnum(f) + '</button>').join('') +
          '<button class="btn primary" onclick="markAllNotifsRead()">✓ Mark All Read</button>' +
        '</div>' +
      '</div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr><th>Priority</th><th>Title</th><th>Message</th><th>Time (IST)</th><th>Status</th><th>Action</th></tr></thead><tbody>' +
      (rows.length ? rows.map((n) => {
        return '<tr>' +
          '<td><span class="pill ' + (n.priority === 'URGENT' ? 'danger' : 'info') + '">' + fmtEnum(n.priority) + '</span></td>' +
          '<td><strong>' + esc(n.title) + '</strong></td>' +
          '<td>' + esc(n.body) + '</td>' +
          '<td class="sub tabular">' + fmtIST(n.createdAtUtc) + '</td>' +
          '<td><span class="pill ' + (n.readStatus === 'UNREAD' ? 'warning' : 'success') + '">' + fmtEnum(n.readStatus) + '</span></td>' +
          '<td style="display:flex;gap:6px;">' +
            (n.readStatus === 'UNREAD' ? '<button class="btn btn-sm" onclick="markOneNotifRead(\\'' + n.id + '\\')">Mark Read</button>' : '') +
            (n.targetPage ? '<button class="btn btn-sm primary" onclick="markOneNotifRead(\\'' + n.id + '\\');navigate(\\'' + n.targetPage + '\\')">Open →</button>' : '') +
          '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6" class="empty-state">No notifications match this filter.</td></tr>') +
      '</tbody></table></div></div>';
  }
`;
//# sourceMappingURL=views-portals.js.map