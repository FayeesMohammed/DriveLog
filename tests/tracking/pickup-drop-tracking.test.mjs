import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDrivingRoute,
  geocodeAddress,
  isValidCoordinate,
  minDistanceToPolylineMeters,
  TrackingSessionStore,
} from '../../scripts/tracking-service.mjs';

test('Tracking: coordinate validation and polyline deviation calculation', () => {
  assert.equal(isValidCoordinate(12.9716, 77.5946), true);
  assert.equal(isValidCoordinate(95, 77.59), false);
  assert.equal(isValidCoordinate(12.97, 200), false);

  const line = [
    [77.6000, 12.9700],
    [77.6100, 12.9700],
  ];
  const onRoute = minDistanceToPolylineMeters(12.9700, 77.6050, line);
  assert.ok(onRoute < 5, `Expected < 5m on route, got ${onRoute}`);

  const offRoute = minDistanceToPolylineMeters(12.9720, 77.6050, line);
  assert.ok(offRoute > 180, `Expected > 180m off route, got ${offRoute}`);
});

test('Tracking: tenant isolation, role authorization, trip lifecycle, and stale GPS state', async () => {
  const store = new TrackingSessionStore();
  const sess = store.getOrCreateSession('school-test-trk', 'branch-1');
  const admin = { id: 'u-adm', role: 'admin', full_name: 'Admin User', school_id: 'school-test-trk' };
  const otherSchoolAdmin = { id: 'u-other', role: 'admin', full_name: 'Other Admin', school_id: 'school-other' };
  const learnerOwn = { id: 'u-stu-1', role: 'learner', full_name: 'Student One', school_id: 'school-test-trk', linked_entity_id: 'stu-1' };
  const learnerOther = { id: 'u-stu-2', role: 'learner', full_name: 'Student Two', school_id: 'school-test-trk', linked_entity_id: 'stu-2' };

  sess.studentId = 'stu-1';
  assert.equal(store.canView(sess, admin), true);
  assert.equal(store.canView(sess, otherSchoolAdmin), false);
  assert.equal(store.canView(sess, learnerOwn), true);
  assert.equal(store.canView(sess, learnerOther), false);
  assert.equal(store.canControlTrip(sess, learnerOwn), false);
  assert.equal(store.canControlTrip(sess, admin), true);

  // Start trip
  const started = store.startTrip(sess, admin, { assignedInstructorName: 'Asha Rao', vehicleReg: 'KA01AB1234' });
  assert.equal(started.status, 'READY_FOR_PICKUP');
  assert.equal(started.isActiveTrip, true);

  // Duplicate start rejected
  assert.throws(() => store.startTrip(sess, admin), /already active/);

  // Live GPS sample
  const afterGps1 = await store.recordGpsUpdate(sess, admin, {
    lat: 12.9756,
    lng: 77.6066,
    accuracy: 12,
    speed: 8,
    heading: 90,
    timestamp: new Date().toISOString(),
  });
  assert.equal(afterGps1.signalState, 'LIVE');
  assert.equal(afterGps1.status, 'ARRIVED_AT_PICKUP');

  // Confirm pickup -> PASSENGER_PICKED_UP
  const picked = store.confirmPickup(sess, admin, {});
  assert.equal(picked.status, 'PASSENGER_PICKED_UP');
  assert.ok(picked.pickupConfirmation?.timestamp);

  // Second GPS sample -> IN_TRANSIT + travelled distance
  const afterGps2 = await store.recordGpsUpdate(sess, admin, {
    lat: 12.9766,
    lng: 77.6166,
    accuracy: 10,
    speed: 9,
    heading: 85,
    timestamp: new Date().toISOString(),
  });
  assert.equal(afterGps2.status, 'IN_TRANSIT');
  assert.ok(afterGps2.travelledDistanceMeters > 500);

  // Stale GPS detection (90s old -> STALE, 180s old -> SIGNAL_LOST)
  sess.latestLocation.timestamp = new Date(Date.now() - 90_000).toISOString();
  assert.equal(store.computeLiveView(sess).signalState, 'STALE');
  sess.latestLocation.timestamp = new Date(Date.now() - 180_000).toISOString();
  assert.equal(store.computeLiveView(sess).signalState, 'SIGNAL_LOST');

  // Confirm dropoff -> COMPLETED
  const completed = store.confirmDropoff(sess, admin, {});
  assert.equal(completed.status, 'COMPLETED');
  assert.equal(completed.isActiveTrip, false);
  assert.ok(completed.dropoffConfirmation?.timestamp);
});

test('Tracking: OSRM route calculation and Nominatim geocoding live check', async () => {
  const route = await calculateDrivingRoute({
    originLat: 12.9756,
    originLng: 77.6066,
    destLat: 12.9784,
    destLng: 77.6408,
    preference: 'FASTEST',
  });
  assert.equal(route.provider, 'OSRM');
  assert.ok(route.routes.length >= 1);
  assert.ok(route.routes[0].distanceMeters > 1000);
  assert.ok(route.routes[0].durationSeconds > 60);
  assert.ok(Array.isArray(route.routes[0].geometry.coordinates));

  const places = await geocodeAddress('MG Road Bengaluru');
  assert.ok(Array.isArray(places));
  assert.ok(places.length >= 1);
  assert.equal(isValidCoordinate(places[0].lat, places[0].lng), true);
});
