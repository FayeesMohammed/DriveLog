export const CLIENT_STORE_SCRIPT = `
  const STORAGE_KEY = 'driveflow_saas_state_v4';

  const DEFAULT_APP_STATE = {
    role: 'ADMIN',
    page: 'dashboard',
    preset: 'THIS_MONTH',
    calView: 'MONTH',
    notifFilter: 'ALL',
    enqTab: 'ALL',
    financeTab: 'INVOICES',
    searchQuery: '',
    sortField: '',
    sortDir: 'asc',
    drawer: null,
    activeLearnerId: '',
    activeInstructorId: '',
    coursePriceLogs: [],
    aiCoachMessages: [
      {
        role: 'assistant',
        text: 'Namaste! I am your DriveFlow AI Driving Coach. Tell me what you want to improve (e.g. clutch control, hill starts, reverse parking) or ask any RTO test question!',
      },
    ],
    upiSettings: {
      upiId: '',
      accountHolder: 'Apex Driving Academy',
      instructions: 'Pay exact invoice amount via GPay, PhonePe, or Paytm. Enter your 12-digit UTR / Reference ID and upload the screenshot for verification.',
      qrDataUrl: '',
    },
    enquiries: [],
    learners: [],
    instructors: [],
    courses: [],
    vehicles: [],
    bookings: [],
    officialTests: [],
    mockAttempts: [],
    invoices: [],
    disbursements: [],
    payrollBatches: [],
    notifications: [],
    leaves: [],
    sosAlerts: [],
    gpsTracking: {
      baseLat: 12.9716,
      baseLng: 77.5946,
      pickupLat: 12.9784,
      pickupLng: 77.6408,
      dropLat: 12.9611,
      dropLng: 77.6012,
      pickupLabel: 'Learner Pickup Point',
      dropLabel: 'Drop Point',
      simRunning: false,
      useLiveGps: false,
      progress: 0.2,
      liveLat: 12.9716,
      liveLng: 77.5946,
    },
  };

  function loadAppState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.learners) && Array.isArray(parsed.invoices)) {
          if (!Array.isArray(parsed.leaves)) parsed.leaves = [];
          if (!Array.isArray(parsed.sosAlerts)) parsed.sosAlerts = [];
          if (!parsed.gpsTracking) parsed.gpsTracking = DEFAULT_APP_STATE.gpsTracking;
          return parsed;
        }
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
  }

  let appState = loadAppState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch (e) {}
  }

  function resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    appState = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
    saveState();
    toast('Workspace cleared to clean initial state', 'success');
    renderAll();
  }

  function getUnreadCountForRole(role) {
    return (appState.notifications || []).filter((n) => n.role === role && n.readStatus === 'UNREAD').length;
  }

  function pushNotification(role, priority, title, body, targetPage) {
    appState.notifications.unshift({
      id: 'ntf-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      role,
      priority: priority || 'NORMAL',
      title,
      body,
      createdAtUtc: new Date().toISOString(),
      readStatus: 'UNREAD',
      targetPage: targetPage || 'dashboard',
    });
    saveState();
    syncHeaderBadge();
  }

  function syncHeaderBadge() {
    const count = getUnreadCountForRole(appState.role);
    const badge = document.getElementById('unread-badge');
    if (badge) {
      badge.textContent = String(count);
      badge.classList.toggle('hidden', count === 0);
    }
    const navBadge = document.getElementById('nav-notif-badge');
    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.style.display = count > 0 ? 'inline-block' : 'none';
    }
  }

  function getLearner(id) {
    if (!id) return appState.learners[0] || null;
    return appState.learners.find((l) => l.id === id) || null;
  }
  function getInstructor(id) {
    if (!id) return null;
    return appState.instructors.find((i) => i.id === id) || null;
  }
  function getVehicle(id) {
    if (!id) return null;
    return appState.vehicles.find((v) => v.id === id) || null;
  }
  function getCourse(id) {
    if (!id) return null;
    return appState.courses.find((c) => c.id === id) || null;
  }
`;
//# sourceMappingURL=store.js.map