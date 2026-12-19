/**
 * Frontend context selector helper.
 * Changing selected school/branch updates UI context only and never grants authorization;
 * the backend remains authoritative.
 */
export function selectActiveBranch(session, branchId) {
    if (branchId && !session.availableBranchIds.includes(branchId)) {
        throw new Error('Branch is not in user available branches');
    }
    return {
        ...session,
        activeBranchId: branchId,
        mode: branchId ? 'BRANCH_OPERATIONS' : session.mode,
    };
}
//# sourceMappingURL=context-shell.js.map