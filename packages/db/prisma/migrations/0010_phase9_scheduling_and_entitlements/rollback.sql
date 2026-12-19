-- Corrective rollback for Phase 9 exclusion constraint and RLS policies
ALTER TABLE "ResourceReservation" DROP CONSTRAINT IF EXISTS "ResourceReservation_no_overlap_excl";
DROP POLICY IF EXISTS "tenant_isolation_booking" ON "Booking";
DROP POLICY IF EXISTS "tenant_isolation_resource_reservation" ON "ResourceReservation";
DROP POLICY IF EXISTS "tenant_isolation_entitlement_grant" ON "EntitlementGrant";
DROP POLICY IF EXISTS "tenant_isolation_entitlement_ledger" ON "EntitlementLedgerEntry";
DROP POLICY IF EXISTS "tenant_isolation_entitlement_res" ON "EntitlementReservation";
DROP POLICY IF EXISTS "tenant_isolation_recurring_series" ON "RecurringBookingSeries";
DROP POLICY IF EXISTS "tenant_isolation_waitlist_entry" ON "BookingWaitlistEntry";
DROP POLICY IF EXISTS "tenant_isolation_booking_disruption" ON "BookingDisruption";
