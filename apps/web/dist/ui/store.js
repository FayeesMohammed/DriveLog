export const CLIENT_STORE_SCRIPT = `
  const STORAGE_KEY = 'drivelog_saas_state_v5';
  function getStorageKey() {
    const sid = (typeof window !== 'undefined' && window.__authUser && window.__authUser.school_id) ? window.__authUser.school_id : 'default';
    return STORAGE_KEY + '_' + sid;
  }
  function getActiveSchoolName() {
    if (typeof window !== 'undefined' && window.__authUser && window.__authUser.school_name) {
      return window.__authUser.school_name;
    }
    return 'DriveLog';
  }

  const DEFAULT_APP_STATE = {
    role: 'ADMIN',
    page: 'dashboard',
    preset: 'THIS_MONTH',
    calView: 'MONTH',
    notifFilter: 'ALL',
    enqTab: 'ALL',
    learnerFilter: 'ALL',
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
        text: 'Namaste! I am your DriveLog AI Driving Coach. Tell me what you want to improve (e.g. clutch control, hill starts, reverse parking) or ask any RTO test question!',
      },
    ],
    upiSettings: {
      upiId: '',
      accountHolder: 'DriveLog',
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

  const SHARED_DATA_KEYS = [
    'enquiries',
    'learners',
    'instructors',
    'courses',
    'vehicles',
    'bookings',
    'officialTests',
    'mockAttempts',
    'invoices',
    'disbursements',
    'payrollBatches',
    'notifications',
    'leaves',
    'sosAlerts',
    'coursePriceLogs',
    'upiSettings',
    'gpsTracking',
  ];

  function extractSharedState(st) {
    const out = {};
    for (const k of SHARED_DATA_KEYS) {
      if (st && st[k] !== undefined) out[k] = st[k];
    }
    return out;
  }

  function hasSharedData(st) {
    if (!st || typeof st !== 'object') return false;
    const arrKeys = [
      'enquiries', 'learners', 'instructors', 'courses', 'vehicles', 'bookings',
      'officialTests', 'mockAttempts', 'invoices', 'disbursements', 'payrollBatches',
      'notifications', 'leaves', 'sosAlerts', 'coursePriceLogs',
    ];
    for (const k of arrKeys) {
      if (Array.isArray(st[k]) && st[k].length > 0) return true;
    }
    if (st.upiSettings && (st.upiSettings.upiId || st.upiSettings.qrDataUrl)) return true;
    return false;
  }

  let serverSyncTimer = null;
  let stateVersion = 0;
  let hydrateAbortCtrl = null;

  async function pushStateToServer() {
    if (typeof window === 'undefined' || !window.__authUser) return;
    try {
      await fetch('/api/app-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ state: extractSharedState(appState) }),
      });
    } catch (e) {
      console.warn('State sync failed:', e);
    }
  }

  async function hydrateFromServer() {
    if (typeof window === 'undefined' || !window.__authUser) return;
    if (hydrateAbortCtrl) {
      try { hydrateAbortCtrl.abort(); } catch {}
    }
    hydrateAbortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = hydrateAbortCtrl ? setTimeout(() => hydrateAbortCtrl.abort(), 8000) : null;
    const startVersion = stateVersion;

    const saved = localStorage.getItem(getStorageKey());
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        for (const k of SHARED_DATA_KEYS) {
          if (parsed[k] !== undefined) appState[k] = parsed[k];
        }
      } catch (e) {}
    } else {
      for (const k of SHARED_DATA_KEYS) {
        appState[k] = JSON.parse(JSON.stringify(DEFAULT_APP_STATE[k]));
      }
    }
    try {
      const res = await fetch('/api/app-state', hydrateAbortCtrl ? { signal: hydrateAbortCtrl.signal } : undefined);
      if (timeoutId) clearTimeout(timeoutId);
      if (!res.ok) return;
      const data = await res.json();
      if (stateVersion !== startVersion) {
        await pushStateToServer();
        return;
      }
      if (data && data.state && hasSharedData(data.state)) {
        for (const k of SHARED_DATA_KEYS) {
          if (data.state[k] !== undefined) appState[k] = data.state[k];
        }
        saveState(true);
        if (typeof renderAll === 'function') renderAll();
      } else if (hasSharedData(appState)) {
        await pushStateToServer();
      }
    } catch (e) {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  function saveState(skipServerSync) {
    if (!skipServerSync) stateVersion += 1;
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(appState));
    } catch (e) {
      console.warn('localStorage quota warning:', e);
    }
    if (!skipServerSync && typeof window !== 'undefined' && window.__authUser) {
      if (serverSyncTimer) clearTimeout(serverSyncTimer);
      serverSyncTimer = setTimeout(() => { pushStateToServer(); }, 250);
    }
  }

  function resetDemoData() {
    localStorage.removeItem(getStorageKey());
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