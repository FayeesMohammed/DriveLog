export function createInMemoryPhase2Store() {
    return {
        users: new Map(),
        memberships: new Map(),
        profileLinks: [],
        roles: new Map(),
        userRoles: [],
        directGrants: [],
        securityPolicies: new Map(),
        sodWaivers: new Map(),
        invitations: new Map(),
        platformAdmins: new Map(),
        exceptionalGrants: new Map(),
    };
}
//# sourceMappingURL=identity-store.js.map