import {
  AccountStatus,
  BranchRestrictionMode,
  MembershipKind,
  PlatformRole,
  ProfileType,
  SchoolRole,
  ScopeKind,
  SoDRuleKey,
  StudentAccountProvisioningMode,
} from '@driveflow/contracts';

export interface StoredUser {
  id: string;
  email: string | null;
  phoneE164: string | null;
  fullName: string;
  passwordHash: string | null;
  status: AccountStatus;
  mustChangePassword: boolean;
  createdAt: string;
}

export interface StoredMembership {
  id: string;
  userId: string;
  schoolId: string;
  kind: MembershipKind;
  role: SchoolRole;
  status: AccountStatus;
  allBranches: boolean;
  assignedBranchIds: string[];
}

export interface StoredProfileLink {
  userId: string;
  schoolId: string;
  profileType: ProfileType;
  profileId: string;
}

export interface StoredRolePermission {
  permissionKey: string;
  scopeKind: ScopeKind;
}

export interface StoredRole {
  id: string;
  schoolId: string;
  key: string;
  name: string;
  description: string;
  isSystem: boolean;
  isActive: boolean;
  permissions: StoredRolePermission[];
  version: number;
}

export interface StoredUserRole {
  membershipId: string;
  schoolId: string;
  roleId: string;
  branchRestrictionMode: BranchRestrictionMode;
}

export interface StoredDirectGrant {
  id: string;
  membershipId: string;
  schoolId: string;
  permissionKey: string;
  scopeKind: ScopeKind;
  expiresAtMs: number | null;
  grantedBy: string;
}

export interface StoredSecurityPolicy {
  schoolId: string;
  requireMfaForSensitiveRoles: boolean;
  allowInstructorPhoneOtp: boolean;
  studentAccountProvisioning: StudentAccountProvisioningMode;
  sessionIdleMinutes: number;
  sessionAbsoluteMinutes: number;
}

export interface StoredSoDWaiver {
  id: string;
  schoolId: string;
  ruleKey: SoDRuleKey;
  reason: string;
  approvedBy: string;
  isActive: boolean;
  createdAt: string;
}

export interface StoredStaffInvitation {
  id: string;
  schoolId: string;
  identifier: string;
  tokenHash: string;
  roleIds: string[];
  allBranches: boolean;
  branchIds: string[];
  expiresAtMs: number;
  acceptedAtMs: number | null;
  voidedAtMs: number | null;
}

export interface StoredPlatformAdmin {
  id: string;
  email: string;
  fullName: string;
  role: PlatformRole;
  passwordHash: string | null;
  isActive: boolean;
}

export interface StoredTwoPersonExceptionalGrant {
  id: string;
  requestedByAdminId: string;
  approvedByAdminId: string | null;
  schoolId: string;
  reason: string;
  dataClasses: string[];
  isReadOnly: boolean;
  status: 'PENDING_APPROVAL' | 'ACTIVE' | 'EXPIRED' | 'REVOKED';
  requestedAtMs: number;
  approvedAtMs: number | null;
  expiresAtMs: number;
  revokedAtMs: number | null;
}

export interface Phase2Store {
  users: Map<string, StoredUser>;
  memberships: Map<string, StoredMembership>;
  profileLinks: StoredProfileLink[];
  roles: Map<string, StoredRole>;
  userRoles: StoredUserRole[];
  directGrants: StoredDirectGrant[];
  securityPolicies: Map<string, StoredSecurityPolicy>;
  sodWaivers: Map<string, StoredSoDWaiver>;
  invitations: Map<string, StoredStaffInvitation>;
  platformAdmins: Map<string, StoredPlatformAdmin>;
  exceptionalGrants: Map<string, StoredTwoPersonExceptionalGrant>;
}

export function createInMemoryPhase2Store(): Phase2Store {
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
