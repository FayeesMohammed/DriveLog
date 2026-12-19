# Multi-School Architecture

## Organizational Hierarchy
1. **Platform**: Top-level operating environment. Owns platform administrators, platform configuration, platform audit events, and school onboarding/lifecycle.
2. **School**: Independent customer tenant. Owns its users/memberships, branches, students, instructors, bookings, lessons, vehicles, documents, financials, and settings. Single-school deployments operate as one school with one headquarters branch.
3. **Branch**: Physical or operational location belonging to exactly one school (`(branchId, schoolId) -> Branch(id, schoolId)`).

## School Lifecycle
- `PENDING_SETUP` -> `ACTIVE` -> `SUSPENDED` -> `ARCHIVED`
- Suspending a school preserves all business records while blocking new operational activity.

## Settings Precedence
`Platform default -> School setting -> Branch override`
Branch overrides are validated against branch ownership and cannot override platform security rules.
