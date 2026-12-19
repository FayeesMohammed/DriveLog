import {
  BranchStatus,
  OperationSource,
  PlatformRole,
  Provenance,
  SchoolRole,
  SchoolStatus,
} from './enums.js';
import {
  BranchOperationContext,
  PlatformOperationContext,
  SchoolOperationContext,
} from './context.js';
import { BranchDto, SchoolDto, SchoolMembershipDto } from './dtos.js';

export interface MultiSchoolTestFixtures {
  readonly platformAdmin: {
    readonly userId: string;
    readonly role: PlatformRole;
    readonly context: PlatformOperationContext;
  };
  readonly schools: {
    readonly schoolA: SchoolDto;
    readonly schoolB: SchoolDto;
  };
  readonly branches: {
    readonly schoolABranch1: BranchDto;
    readonly schoolABranch2: BranchDto;
    readonly schoolBBranch1: BranchDto;
    readonly schoolBBranch2: BranchDto;
  };
  readonly memberships: {
    readonly schoolAAdmin: SchoolMembershipDto;
    readonly schoolABranch1User: SchoolMembershipDto;
    readonly schoolBAdmin: SchoolMembershipDto;
    readonly schoolBBranch1User: SchoolMembershipDto;
  };
  readonly contexts: {
    readonly schoolAAdmin: SchoolOperationContext;
    readonly schoolABranch1: BranchOperationContext;
    readonly schoolBAdmin: SchoolOperationContext;
    readonly schoolBBranch1: BranchOperationContext;
  };
  readonly sampleRecords: {
    readonly schoolAStudentId: string;
    readonly schoolBStudentId: string;
    readonly schoolABookingId: string;
    readonly schoolBBookingId: string;
    readonly provenance: Provenance;
  };
}

export function createMultiSchoolTestFixtures(): MultiSchoolTestFixtures {
  const now = new Date('2026-01-01T00:00:00.000Z').toISOString();

  const schoolA: SchoolDto = {
    id: 'school-a',
    code: 'ALPHA-DS',
    name: 'Alpha Driving School',
    status: SchoolStatus.ACTIVE,
    timezone: 'America/New_York',
    currency: 'USD',
    locale: 'en-US',
    createdAt: now,
    updatedAt: now,
  };

  const schoolB: SchoolDto = {
    id: 'school-b',
    code: 'BETA-DS',
    name: 'Beta Driving School',
    status: SchoolStatus.ACTIVE,
    timezone: 'Europe/London',
    currency: 'GBP',
    locale: 'en-GB',
    createdAt: now,
    updatedAt: now,
  };

  const schoolABranch1: BranchDto = {
    id: 'branch-a-1',
    schoolId: schoolA.id,
    name: 'Alpha HQ',
    isHeadquarters: true,
    address: '100 Main St',
    phone: '+1-555-0101',
    email: 'hq@alpha.example',
    operatingHours: null,
    timezoneOverride: null,
    status: BranchStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  const schoolABranch2: BranchDto = {
    id: 'branch-a-2',
    schoolId: schoolA.id,
    name: 'Alpha North',
    isHeadquarters: false,
    address: '200 North Ave',
    phone: '+1-555-0102',
    email: 'north@alpha.example',
    operatingHours: null,
    timezoneOverride: null,
    status: BranchStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  const schoolBBranch1: BranchDto = {
    id: 'branch-b-1',
    schoolId: schoolB.id,
    name: 'Beta HQ',
    isHeadquarters: true,
    address: '10 High St',
    phone: '+44-20-7946-0001',
    email: 'hq@beta.example',
    operatingHours: null,
    timezoneOverride: null,
    status: BranchStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  const schoolBBranch2: BranchDto = {
    id: 'branch-b-2',
    schoolId: schoolB.id,
    name: 'Beta West',
    isHeadquarters: false,
    address: '20 West Rd',
    phone: '+44-20-7946-0002',
    email: 'west@beta.example',
    operatingHours: null,
    timezoneOverride: null,
    status: BranchStatus.ACTIVE,
    createdAt: now,
    updatedAt: now,
  };

  return {
    platformAdmin: {
      userId: 'platform-admin-1',
      role: PlatformRole.PLATFORM_SUPER_ADMIN,
      context: {
        schoolId: null,
        branchId: null,
        actor: {
          userId: 'platform-admin-1',
          isSystem: false,
          platformRole: PlatformRole.PLATFORM_SUPER_ADMIN,
        },
        effectivePermissions: ['CAN_VIEW_SCHOOLS', 'CAN_CREATE_SCHOOLS', 'CAN_ACTIVATE_SCHOOLS', 'CAN_SUSPEND_SCHOOLS', 'CAN_ASSIGN_SCHOOL_ADMINISTRATORS', 'CAN_REQUEST_EXCEPTIONAL_ACCESS', 'CAN_APPROVE_EXCEPTIONAL_ACCESS'],
        source: OperationSource.PLATFORM,
        correlationId: 'corr-platform-1',
        isPlatformOperation: true,
        branchRequirement: 'ABSENT',
      },
    },
    schools: { schoolA, schoolB },
    branches: {
      schoolABranch1,
      schoolABranch2,
      schoolBBranch1,
      schoolBBranch2,
    },
    memberships: {
      schoolAAdmin: {
        id: 'mem-a-admin',
        userId: 'user-a-admin',
        schoolId: schoolA.id,
        role: SchoolRole.SCHOOL_ADMIN,
        allBranches: true,
        assignedBranchIds: [schoolABranch1.id, schoolABranch2.id],
        isActive: true,
      },
      schoolABranch1User: {
        id: 'mem-a-branch1',
        userId: 'user-a-branch1',
        schoolId: schoolA.id,
        role: SchoolRole.BRANCH_MANAGER,
        allBranches: false,
        assignedBranchIds: [schoolABranch1.id],
        isActive: true,
      },
      schoolBAdmin: {
        id: 'mem-b-admin',
        userId: 'user-b-admin',
        schoolId: schoolB.id,
        role: SchoolRole.SCHOOL_ADMIN,
        allBranches: true,
        assignedBranchIds: [schoolBBranch1.id, schoolBBranch2.id],
        isActive: true,
      },
      schoolBBranch1User: {
        id: 'mem-b-branch1',
        userId: 'user-b-branch1',
        schoolId: schoolB.id,
        role: SchoolRole.BRANCH_MANAGER,
        allBranches: false,
        assignedBranchIds: [schoolBBranch1.id],
        isActive: true,
      },
    },
    contexts: {
      schoolAAdmin: {
        schoolId: schoolA.id,
        branchId: null,
        actor: {
          userId: 'user-a-admin',
          isSystem: false,
          schoolRole: SchoolRole.SCHOOL_ADMIN,
        },
        effectivePermissions: ['CAN_VIEW_USERS', 'CAN_MANAGE_ROLES', 'CAN_ASSIGN_PERMISSIONS', 'CAN_VIEW_BRANCHES', 'CAN_MANAGE_BRANCHES', 'CAN_VIEW_STUDENT_DOCUMENTS', 'CAN_UPLOAD_STUDENT_DOCUMENTS'],
        source: OperationSource.API,
        correlationId: 'corr-a-admin',
        isPlatformOperation: false,
        branchRequirement: 'OPTIONAL',
      },
      schoolABranch1: {
        schoolId: schoolA.id,
        branchId: schoolABranch1.id,
        actor: {
          userId: 'user-a-branch1',
          isSystem: false,
          schoolRole: SchoolRole.BRANCH_MANAGER,
        },
        effectivePermissions: ['CAN_VIEW_BRANCHES', 'CAN_MANAGE_BRANCHES', 'CAN_VIEW_STUDENT_DOCUMENTS', 'CAN_UPLOAD_STUDENT_DOCUMENTS'],
        source: OperationSource.API,
        correlationId: 'corr-a-branch1',
        isPlatformOperation: false,
        branchRequirement: 'MANDATORY',
      },
      schoolBAdmin: {
        schoolId: schoolB.id,
        branchId: null,
        actor: {
          userId: 'user-b-admin',
          isSystem: false,
          schoolRole: SchoolRole.SCHOOL_ADMIN,
        },
        effectivePermissions: ['CAN_VIEW_USERS', 'CAN_MANAGE_ROLES', 'CAN_ASSIGN_PERMISSIONS', 'CAN_VIEW_BRANCHES', 'CAN_MANAGE_BRANCHES', 'CAN_VIEW_STUDENT_DOCUMENTS', 'CAN_UPLOAD_STUDENT_DOCUMENTS'],
        source: OperationSource.API,
        correlationId: 'corr-b-admin',
        isPlatformOperation: false,
        branchRequirement: 'OPTIONAL',
      },
      schoolBBranch1: {
        schoolId: schoolB.id,
        branchId: schoolBBranch1.id,
        actor: {
          userId: 'user-b-branch1',
          isSystem: false,
          schoolRole: SchoolRole.BRANCH_MANAGER,
        },
        effectivePermissions: ['CAN_VIEW_BRANCHES', 'CAN_MANAGE_BRANCHES', 'CAN_VIEW_STUDENT_DOCUMENTS', 'CAN_UPLOAD_STUDENT_DOCUMENTS'],
        source: OperationSource.API,
        correlationId: 'corr-b-branch1',
        isPlatformOperation: false,
        branchRequirement: 'MANDATORY',
      },
    },
    sampleRecords: {
      schoolAStudentId: 'student-a-1',
      schoolBStudentId: 'student-b-1',
      schoolABookingId: 'booking-a-1',
      schoolBBookingId: 'booking-b-1',
      provenance: Provenance.NATIVE,
    },
  };
}
