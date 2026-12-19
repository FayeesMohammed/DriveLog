-- Phase 9 Unified Scheduling, Entitlement Ledger, Waitlists & Disruptions Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevent overlapping confirmed resource reservations (instructor, vehicle, or simulator)
ALTER TABLE "ResourceReservation"
  ADD CONSTRAINT "ResourceReservation_no_overlap_excl"
  EXCLUDE USING gist (
    "schoolId" WITH =,
    "resourceType" WITH =,
    "resourceId" WITH =,
    tstzrange("startAtUtc", "endAtUtc") WITH &&
  )
  WHERE ("isReleased" = false);

ALTER TABLE "Booking" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ResourceReservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EntitlementGrant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EntitlementLedgerEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EntitlementReservation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RecurringBookingSeries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BookingWaitlistEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BookingDisruption" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_booking" ON "Booking"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_resource_reservation" ON "ResourceReservation"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_entitlement_grant" ON "EntitlementGrant"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_entitlement_ledger" ON "EntitlementLedgerEntry"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_entitlement_res" ON "EntitlementReservation"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_recurring_series" ON "RecurringBookingSeries"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_waitlist_entry" ON "BookingWaitlistEntry"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));

CREATE POLICY "tenant_isolation_booking_disruption" ON "BookingDisruption"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
