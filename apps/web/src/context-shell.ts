import { PlatformRole, SchoolRole } from '@driveflow/contracts';

export type AdminSurfaceMode =
  | 'PLATFORM_ADMIN'
  | 'SCHOOL_ADMIN'
  | 'BRANCH_OPERATIONS';

export interface FrontendSessionContext {
  readonly userId: string;
  readonly mode: AdminSurfaceMode;
  readonly platformRole: PlatformRole | null;
  readonly activeSchoolId: string | null;
  readonly activeBranchId: string | null;
  readonly schoolRole: SchoolRole | null;
  readonly availableSchoolIds: readonly string[];
  readonly availableBranchIds: readonly string[];
}

/**
 * Frontend context selector helper.
 * Changing selected school/branch updates UI context only and never grants authorization;
 * the backend remains authoritative.
 */
export function selectActiveBranch(
  session: FrontendSessionContext,
  branchId: string | null,
): FrontendSessionContext {
  if (branchId && !session.availableBranchIds.includes(branchId)) {
    throw new Error('Branch is not in user available branches');
  }
  return {
    ...session,
    activeBranchId: branchId,
    mode: branchId ? 'BRANCH_OPERATIONS' : session.mode,
  };
}
