import fs from 'node:fs';
import path from 'node:path';
import { getSupabaseConfig } from './auth-and-ai.mjs';

export const TRACKING_STATUSES = [
  'NOT_STARTED',
  'READY_FOR_PICKUP',
  'APPROACHING_PICKUP',
  'ARRIVED_AT_PICKUP',
  'PASSENGER_PICKED_UP',
  'IN_TRANSIT',
  'APPROACHING_DROPOFF',
  'ARRIVED_AT_DROPOFF',
  'COMPLETED',
  'CANCELLED',
  'LOCATION_UNAVAILABLE',
];

const ACTIVE_TRIP_STATUSES = new Set([
  'READY_FOR_PICKUP',
  'APPROACHING_PICKUP',
  'ARRIVED_AT_PICKUP',
  'PASSENGER_PICKED_UP',
  'IN_TRANSIT',
  'APPROACHING_DROPOFF',
  'ARRIVED_AT_DROPOFF',
]);

const TRACKING_FILE = path.resolve(process.cwd(), '.data', 'driveflow-tracking-sessions.json');

export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function minDistanceToPolylineMeters(lat, lng, coordsLngLat) {
  if (!Array.isArray(coordsLngLat) || coordsLngLat.length === 0) return Infinity;
  let minD = Infinity;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  const toXY = (la, ln) => ({
    x: ln * 111320 * cosLat,
    y: la * 110540,
  });
  const p = toXY(lat, lng);
  for (let i = 0; i < coordsLngLat.length; i++) {
    const [ln1, la1] = coordsLngLat[i];
    if (i === coordsLngLat.length - 1) {
      const q = toXY(la1, ln1);
      minD = Math.min(minD, Math.hypot(p.x - q.x, p.y - q.y));
      break;
    }
    const [ln2, la2] = coordsLngLat[i + 1];
    const a = toXY(la1, ln1);
    const b = toXY(la2, ln2);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    let t = 0;
    if (lenSq > 0) {
      t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    }
    const projX = a.x + t * dx;
    const projY = a.y + t * dy;
    minD = Math.min(minD, Math.hypot(p.x - projX, p.y - projY));
  }
  return minD;
}

export async function geocodeAddress(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return [];
  const baseUrl = (process.env.GEOCODING_PROVIDER_URL || 'https://nominatim.openstreetmap.org').replace(/\/$/, '');
  const url = `${baseUrl}/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(q)}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'DriveFlow-Tracking/1.0 (driving-school-platform)',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`Geocoding provider returned HTTP ${resp.status}`);
  }
  const rows = await resp.json();
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => ({
    placeId: String(r.place_id || ''),
    formattedAddress: String(r.display_name || ''),
    lat: Number(r.lat),
    lng: Number(r.lon),
    type: String(r.type || ''),
  })).filter((r) => isValidCoordinate(r.lat, r.lng));
}

export async function reverseGeocode(lat, lng) {
  if (!isValidCoordinate(lat, lng)) {
    throw new Error('Invalid coordinates for reverse geocoding');
  }
  const baseUrl = (process.env.GEOCODING_PROVIDER_URL || 'https://nominatim.openstreetmap.org').replace(/\/$/, '');
  const url = `${baseUrl}/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'DriveFlow-Tracking/1.0 (driving-school-platform)',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error(`Reverse geocoding provider returned HTTP ${resp.status}`);
  }
  const data = await resp.json();
  return {
    placeId: data.place_id ? String(data.place_id) : '',
    formattedAddress: data.display_name ? String(data.display_name) : `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
    lat,
    lng,
  };
}

export async function calculateDrivingRoute({ originLat, originLng, destLat, destLng, preference = 'FASTEST' }) {
  if (!isValidCoordinate(originLat, originLng) || !isValidCoordinate(destLat, destLng)) {
    throw new Error('Valid pickup and drop-off coordinates are required');
  }
  const baseUrl = (process.env.ROUTING_PROVIDER_URL || 'https://router.project-osrm.org').replace(/\/$/, '');
  const url = `${baseUrl}/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?alternatives=true&overview=full&geometries=geojson&steps=true`;
  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'DriveFlow-Tracking/1.0',
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) {
    throw new Error(`Routing provider returned HTTP ${resp.status}`);
  }
  const data = await resp.json();
  if (data.code !== 'Ok' || !Array.isArray(data.routes) || data.routes.length === 0) {
    throw new Error(data.message || 'No drivable route found between selected locations');
  }
  const mapped = data.routes.map((r, idx) => {
    const steps = [];
    if (Array.isArray(r.legs)) {
      for (const leg of r.legs) {
        if (Array.isArray(leg.steps)) {
          for (const st of leg.steps) {
            steps.push({
              instruction: st.maneuver?.type ? `${st.maneuver.type}${st.maneuver.modifier ? ' ' + st.maneuver.modifier : ''}${st.name ? ' onto ' + st.name : ''}` : (st.name || 'Continue'),
              distanceMeters: Math.round(st.distance || 0),
              durationSeconds: Math.round(st.duration || 0),
            });
          }
        }
      }
    }
    return {
      index: idx,
      label: idx === 0 ? 'Recommended Route' : `Alternative Route ${idx}`,
      distanceMeters: Math.round(r.distance || 0),
      durationSeconds: Math.round(r.duration || 0),
      geometry: r.geometry,
      steps: steps.slice(0, 25),
    };
  });

  let selectedIndex = 0;
  if (preference === 'SHORTEST' && mapped.length > 1) {
    let minIdx = 0;
    for (let i = 1; i < mapped.length; i++) {
      if (mapped[i].distanceMeters < mapped[minIdx].distanceMeters) minIdx = i;
    }
    selectedIndex = minIdx;
  }

  return {
    provider: 'OSRM',
    preference,
    selectedIndex,
    calculatedAt: new Date().toISOString(),
    routes: mapped,
  };
}

export class TrackingSessionStore {
  constructor() {
    this.sessionsBySchool = new Map();
    this.loadLocal();
  }

  loadLocal() {
    if (fs.existsSync(TRACKING_FILE)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(TRACKING_FILE, 'utf8'));
        if (parsed && typeof parsed === 'object') {
          for (const [sid, sess] of Object.entries(parsed)) {
            this.sessionsBySchool.set(sid, sess);
          }
        }
      } catch {}
    }
  }

  saveLocal() {
    const dir = path.dirname(TRACKING_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const obj = Object.fromEntries(this.sessionsBySchool.entries());
    fs.writeFileSync(TRACKING_FILE, JSON.stringify(obj, null, 2), 'utf8');
  }

  async syncToSupabase(schoolId) {
    const cfg = getSupabaseConfig();
    if (!cfg) return;
    const sess = this.sessionsBySchool.get(schoolId);
    if (!sess) return;
    try {
      await fetch(`${cfg.url}/rest/v1/driveflow_app_state?on_conflict=id`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: `tracking_${schoolId}`,
          state_json: sess,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch {}
  }

  async loadFromSupabase(schoolId) {
    const cfg = getSupabaseConfig();
    if (!cfg) return;
    try {
      const resp = await fetch(`${cfg.url}/rest/v1/driveflow_app_state?id=eq.${encodeURIComponent(`tracking_${schoolId}`)}&select=state_json`, {
        headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}` },
      });
      if (resp.ok) {
        const rows = await resp.json();
        const st = rows?.[0]?.state_json;
        if (st && typeof st === 'object' && st.id) {
          this.sessionsBySchool.set(schoolId, st);
          this.saveLocal();
        }
      }
    } catch {}
  }

  getOrCreateSession(schoolId, branchId = 'branch-hq') {
    if (!this.sessionsBySchool.has(schoolId)) {
      this.sessionsBySchool.set(schoolId, {
        id: `trk-${schoolId}-default`,
        schoolId,
        branchId,
        bookingId: null,
        studentId: null,
        assignedInstructorId: null,
        assignedInstructorName: '',
        vehicleId: null,
        vehicleReg: '',
        status: 'NOT_STARTED',
        pickup: {
          formattedAddress: 'MG Road Metro Station, Bengaluru, Karnataka',
          lat: 12.9756,
          lng: 77.6066,
          placeId: '',
          landmark: 'Main Gate Pickup',
        },
        dropoff: {
          formattedAddress: 'Indiranagar 100 Feet Road, Bengaluru, Karnataka',
          lat: 12.9784,
          lng: 77.6408,
          placeId: '',
          landmark: 'Drop Point',
        },
        routeSnapshot: null,
        rerouteSnapshot: null,
        latestLocation: null,
        locationSamples: [],
        travelledDistanceMeters: 0,
        deviationAlert: null,
        pickupConfirmation: null,
        dropoffConfirmation: null,
        startedAt: null,
        endedAt: null,
        startedByUserId: null,
        startedByName: '',
        auditLog: [],
        updatedAt: new Date().toISOString(),
      });
      this.saveLocal();
    }
    return this.sessionsBySchool.get(schoolId);
  }

  canView(session, user) {
    if (!user || !session) return false;
    const userSchool = user.school_id || session.schoolId;
    if (userSchool !== session.schoolId) return false;
    if (['admin', 'office', 'instructor'].includes(user.role)) return true;
    if (user.role === 'learner') {
      if (!session.studentId || !user.linked_entity_id) return true;
      return session.studentId === user.linked_entity_id;
    }
    return false;
  }

  canControlTrip(session, user) {
    if (!user || !session) return false;
    const userSchool = user.school_id || session.schoolId;
    if (userSchool !== session.schoolId) return false;
    if (['admin', 'office'].includes(user.role)) return true;
    if (user.role === 'instructor') {
      if (!session.assignedInstructorId || !user.linked_entity_id) return true;
      return session.assignedInstructorId === user.linked_entity_id;
    }
    return false;
  }

  computeLiveView(session) {
    const now = Date.now();
    let signalState = 'UNAVAILABLE';
    let ageSeconds = null;
    if (session.latestLocation?.timestamp) {
      const ts = new Date(session.latestLocation.timestamp).getTime();
      if (Number.isFinite(ts)) {
        ageSeconds = Math.max(0, Math.round((now - ts) / 1000));
        if (ACTIVE_TRIP_STATUSES.has(session.status)) {
          signalState = ageSeconds <= 30 ? 'LIVE' : ageSeconds <= 120 ? 'STALE' : 'SIGNAL_LOST';
        } else {
          signalState = 'LAST_KNOWN';
        }
      }
    }

    let remainingDistanceMeters = null;
    let etaSeconds = null;
    const activeRoute = session.rerouteSnapshot?.routes?.[session.rerouteSnapshot.selectedIndex || 0]
      || session.routeSnapshot?.routes?.[session.routeSnapshot.selectedIndex || 0];

    if (session.latestLocation && isValidCoordinate(session.latestLocation.lat, session.latestLocation.lng)) {
      const target = ['PASSENGER_PICKED_UP', 'IN_TRANSIT', 'APPROACHING_DROPOFF', 'ARRIVED_AT_DROPOFF'].includes(session.status)
        ? session.dropoff
        : session.pickup;
      if (target && isValidCoordinate(target.lat, target.lng)) {
        const straightDist = haversineMeters(session.latestLocation.lat, session.latestLocation.lng, target.lat, target.lng);
        remainingDistanceMeters = Math.round(straightDist * 1.25);
        const speedMs = session.latestLocation.speed && session.latestLocation.speed > 1 ? session.latestLocation.speed : 7.5;
        etaSeconds = Math.max(60, Math.round(remainingDistanceMeters / speedMs));
      }
    } else if (activeRoute) {
      remainingDistanceMeters = activeRoute.distanceMeters;
      etaSeconds = activeRoute.durationSeconds;
    }

    return {
      ...session,
      isActiveTrip: ACTIVE_TRIP_STATUSES.has(session.status),
      signalState,
      lastUpdateAgeSeconds: ageSeconds,
      remainingDistanceMeters,
      etaSeconds,
    };
  }

  addAudit(session, action, user, details = {}) {
    session.auditLog.unshift({
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action,
      userId: user.id,
      userName: user.full_name,
      role: user.role,
      timestamp: new Date().toISOString(),
      details,
    });
    if (session.auditLog.length > 50) session.auditLog.length = 50;
  }

  updateLocations(session, user, { pickup, dropoff, bookingId, studentId, assignedInstructorId, assignedInstructorName, vehicleId, vehicleReg, routeSnapshot }) {
    if (pickup) {
      if (!isValidCoordinate(Number(pickup.lat), Number(pickup.lng))) {
        throw new Error('Invalid pickup coordinates');
      }
      session.pickup = {
        formattedAddress: String(pickup.formattedAddress || `${Number(pickup.lat).toFixed(5)}, ${Number(pickup.lng).toFixed(5)}`),
        lat: Number(pickup.lat),
        lng: Number(pickup.lng),
        placeId: String(pickup.placeId || ''),
        landmark: String(pickup.landmark || ''),
      };
    }
    if (dropoff) {
      if (!isValidCoordinate(Number(dropoff.lat), Number(dropoff.lng))) {
        throw new Error('Invalid drop-off coordinates');
      }
      session.dropoff = {
        formattedAddress: String(dropoff.formattedAddress || `${Number(dropoff.lat).toFixed(5)}, ${Number(dropoff.lng).toFixed(5)}`),
        lat: Number(dropoff.lat),
        lng: Number(dropoff.lng),
        placeId: String(dropoff.placeId || ''),
        landmark: String(dropoff.landmark || ''),
      };
    }
    if (bookingId !== undefined) session.bookingId = bookingId || null;
    if (studentId !== undefined) session.studentId = studentId || null;
    if (assignedInstructorId !== undefined) session.assignedInstructorId = assignedInstructorId || null;
    if (assignedInstructorName !== undefined) session.assignedInstructorName = String(assignedInstructorName || '');
    if (vehicleId !== undefined) session.vehicleId = vehicleId || null;
    if (vehicleReg !== undefined) session.vehicleReg = String(vehicleReg || '');
    if (routeSnapshot) {
      session.routeSnapshot = routeSnapshot;
      session.rerouteSnapshot = null;
      session.deviationAlert = null;
    }
    session.updatedAt = new Date().toISOString();
    this.addAudit(session, 'LOCATIONS_UPDATED', user, {
      pickup: session.pickup.formattedAddress,
      dropoff: session.dropoff.formattedAddress,
    });
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }

  startTrip(session, user, payload = {}) {
    if (ACTIVE_TRIP_STATUSES.has(session.status)) {
      throw new Error('Tracking session is already active');
    }
    session.status = 'READY_FOR_PICKUP';
    session.startedAt = new Date().toISOString();
    session.endedAt = null;
    session.startedByUserId = user.id;
    session.startedByName = user.full_name;
    session.locationSamples = [];
    session.travelledDistanceMeters = 0;
    session.deviationAlert = null;
    session.rerouteSnapshot = null;
    session.pickupConfirmation = null;
    session.dropoffConfirmation = null;
    if (payload.bookingId !== undefined) session.bookingId = payload.bookingId;
    if (payload.studentId !== undefined) session.studentId = payload.studentId;
    if (payload.assignedInstructorId !== undefined) session.assignedInstructorId = payload.assignedInstructorId;
    if (payload.assignedInstructorName !== undefined) session.assignedInstructorName = payload.assignedInstructorName;
    if (payload.vehicleId !== undefined) session.vehicleId = payload.vehicleId;
    if (payload.vehicleReg !== undefined) session.vehicleReg = payload.vehicleReg;
    session.updatedAt = new Date().toISOString();
    this.addAudit(session, 'TRACKING_STARTED', user, { status: session.status });
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }

  async recordGpsUpdate(session, user, sample) {
    if (!ACTIVE_TRIP_STATUSES.has(session.status)) {
      throw new Error('Tracking session is not active');
    }
    const lat = Number(sample.lat);
    const lng = Number(sample.lng);
    if (!isValidCoordinate(lat, lng)) {
      throw new Error('Invalid GPS coordinates');
    }
    const accuracy = sample.accuracy !== undefined && Number.isFinite(Number(sample.accuracy)) ? Number(sample.accuracy) : null;
    const speed = sample.speed !== undefined && Number.isFinite(Number(sample.speed)) ? Number(sample.speed) : null;
    const heading = sample.heading !== undefined && Number.isFinite(Number(sample.heading)) ? Number(sample.heading) : null;
    const timestamp = sample.timestamp || new Date().toISOString();

    const prev = session.latestLocation;
    if (prev && isValidCoordinate(prev.lat, prev.lng)) {
      const moved = haversineMeters(prev.lat, prev.lng, lat, lng);
      // Filter GPS jitter: ignore steps under 5m or noisy low-accuracy jumps > 80m accuracy
      if (moved >= 5 && (accuracy === null || accuracy <= 80)) {
        session.travelledDistanceMeters = Math.round((session.travelledDistanceMeters || 0) + moved);
      }
    }

    const loc = {
      lat,
      lng,
      accuracy,
      speed,
      heading,
      timestamp,
      sourceDevice: String(sample.sourceDevice || 'browser-geolocation'),
    };
    session.latestLocation = loc;
    session.locationSamples.push(loc);
    if (session.locationSamples.length > 100) session.locationSamples.shift();

    // Update proximity status without altering pickup/dropoff coordinates
    if (session.status === 'READY_FOR_PICKUP') session.status = 'APPROACHING_PICKUP';
    if (session.status === 'APPROACHING_PICKUP' && session.pickup) {
      const dPick = haversineMeters(lat, lng, session.pickup.lat, session.pickup.lng);
      if (dPick <= 75) session.status = 'ARRIVED_AT_PICKUP';
    }
    if (session.status === 'PASSENGER_PICKED_UP') session.status = 'IN_TRANSIT';
    if (session.status === 'IN_TRANSIT' && session.dropoff) {
      const dDrop = haversineMeters(lat, lng, session.dropoff.lat, session.dropoff.lng);
      if (dDrop <= 120) session.status = 'APPROACHING_DROPOFF';
    }

    // Route deviation check against active route polyline (throttled every 15s)
    const activeRoute = session.rerouteSnapshot?.routes?.[session.rerouteSnapshot.selectedIndex || 0]
      || session.routeSnapshot?.routes?.[session.routeSnapshot.selectedIndex || 0];
    const coords = activeRoute?.geometry?.coordinates;
    if (Array.isArray(coords) && coords.length > 1 && (accuracy === null || accuracy <= 60)) {
      const devMeters = Math.round(minDistanceToPolylineMeters(lat, lng, coords));
      const threshold = Math.max(85, (accuracy || 20) * 1.5);
      const lastRerouteAt = session.deviationAlert?.reroutedAt ? new Date(session.deviationAlert.reroutedAt).getTime() : 0;
      if (devMeters > threshold && Date.now() - lastRerouteAt > 15000) {
        const target = ['PASSENGER_PICKED_UP', 'IN_TRANSIT', 'APPROACHING_DROPOFF', 'ARRIVED_AT_DROPOFF'].includes(session.status)
          ? session.dropoff
          : session.pickup;
        try {
          const reroute = await calculateDrivingRoute({
            originLat: lat,
            originLng: lng,
            destLat: target.lat,
            destLng: target.lng,
            preference: session.routeSnapshot?.preference || 'FASTEST',
          });
          session.rerouteSnapshot = reroute;
          session.deviationAlert = {
            detected: true,
            distanceFromRouteMeters: devMeters,
            reroutedAt: new Date().toISOString(),
            reroutedFrom: { lat, lng },
          };
          this.addAudit(session, 'ROUTE_DEVIATION_REROUTED', user, { devMeters });
        } catch {
          session.deviationAlert = {
            detected: true,
            distanceFromRouteMeters: devMeters,
            reroutedAt: new Date().toISOString(),
            reroutedFrom: { lat, lng },
            rerouteError: 'Routing provider unavailable for recalculation',
          };
        }
      } else if (devMeters <= 40 && session.deviationAlert?.detected) {
        session.deviationAlert = null;
      }
    }

    session.updatedAt = new Date().toISOString();
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }

  confirmPickup(session, user, payload = {}) {
    if (!ACTIVE_TRIP_STATUSES.has(session.status)) {
      throw new Error('Start tracking before confirming pickup');
    }
    session.status = 'PASSENGER_PICKED_UP';
    session.pickupConfirmation = {
      timestamp: new Date().toISOString(),
      lat: isValidCoordinate(Number(payload.lat), Number(payload.lng)) ? Number(payload.lat) : session.latestLocation?.lat ?? session.pickup.lat,
      lng: isValidCoordinate(Number(payload.lat), Number(payload.lng)) ? Number(payload.lng) : session.latestLocation?.lng ?? session.pickup.lng,
      confirmedByUserId: user.id,
      confirmedByName: user.full_name,
    };
    session.updatedAt = new Date().toISOString();
    this.addAudit(session, 'PICKUP_CONFIRMED', user, session.pickupConfirmation);
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }

  confirmDropoff(session, user, payload = {}) {
    if (!ACTIVE_TRIP_STATUSES.has(session.status)) {
      throw new Error('Start tracking before confirming drop-off');
    }
    session.status = 'COMPLETED';
    session.endedAt = new Date().toISOString();
    session.dropoffConfirmation = {
      timestamp: session.endedAt,
      lat: isValidCoordinate(Number(payload.lat), Number(payload.lng)) ? Number(payload.lat) : session.latestLocation?.lat ?? session.dropoff.lat,
      lng: isValidCoordinate(Number(payload.lat), Number(payload.lng)) ? Number(payload.lng) : session.latestLocation?.lng ?? session.dropoff.lng,
      confirmedByUserId: user.id,
      confirmedByName: user.full_name,
    };
    session.updatedAt = session.endedAt;
    this.addAudit(session, 'DROPOFF_CONFIRMED', user, session.dropoffConfirmation);
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }

  stopTrip(session, user, reason = 'CANCELLED') {
    const nextStatus = reason === 'LOCATION_UNAVAILABLE' ? 'LOCATION_UNAVAILABLE' : reason === 'COMPLETED' ? 'COMPLETED' : 'CANCELLED';
    session.status = nextStatus;
    session.endedAt = new Date().toISOString();
    session.updatedAt = session.endedAt;
    this.addAudit(session, 'TRACKING_STOPPED', user, { status: nextStatus });
    this.saveLocal();
    this.syncToSupabase(session.schoolId);
    return this.computeLiveView(session);
  }
}
