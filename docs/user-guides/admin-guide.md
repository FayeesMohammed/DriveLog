# School Administrator Guide (Phase 2)

- **Staff Provisioning**: Invite staff via `CAN_INVITE_USERS` (7-day single-use token) or create directly via `CAN_CREATE_USERS` (temporary credential forced to change on first login).
- **Roles & Branch Access**: Assign preset roles (`BRANCH_MANAGER`, `FRONT_DESK`, `ACCOUNTS`, `LICENCE_COORDINATOR`, `INSTRUCTOR`) or create custom roles (`CAN_MANAGE_ROLES`). Custom roles cannot include `★` keys.
- **Security Policy & SoD Waivers**: Configure `requireMfaForSensitiveRoles`, `studentAccountProvisioning` (`ON_ENROLLMENT` or `MANUAL`), and auditable SoD waivers (`CAN_MANAGE_SECURITY_POLICY`).
- **Last-Admin Guard**: The system prevents deactivating or demoting the last active `ADMIN` of a school.
