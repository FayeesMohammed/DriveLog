import { BranchStatus, ExceptionalAccessStatus, Provenance, SchoolRole, SchoolStatus } from './enums.js';
export interface ProvenanceFields {
    readonly provenance: Provenance;
    readonly migrationBatchId: string | null;
}
export interface SchoolDto {
    readonly id: string;
    readonly code: string;
    readonly name: string;
    readonly status: SchoolStatus;
    readonly timezone: string;
    readonly currency: string;
    readonly locale: string;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface BranchDto {
    readonly id: string;
    readonly schoolId: string;
    readonly name: string;
    readonly isHeadquarters: boolean;
    readonly address: string | null;
    readonly phone: string | null;
    readonly email: string | null;
    readonly operatingHours: Record<string, {
        open: string;
        close: string;
    }> | null;
    readonly timezoneOverride: string | null;
    readonly status: BranchStatus;
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface CreateSchoolInput {
    readonly code: string;
    readonly name: string;
    readonly timezone: string;
    readonly currency: string;
    readonly locale: string;
    readonly initialBranch: {
        readonly name: string;
        readonly address?: string | null;
        readonly phone?: string | null;
        readonly email?: string | null;
    };
    readonly firstAdmin: {
        readonly email: string;
        readonly fullName: string;
    };
}
export interface CreateSchoolResult {
    readonly school: SchoolDto;
    readonly initialBranch: BranchDto;
    readonly adminInvitationId: string;
}
export interface CreateBranchInput {
    readonly name: string;
    readonly isHeadquarters?: boolean;
    readonly address?: string | null;
    readonly phone?: string | null;
    readonly email?: string | null;
    readonly timezoneOverride?: string | null;
}
export interface SchoolMembershipDto {
    readonly id: string;
    readonly userId: string;
    readonly schoolId: string;
    readonly role: SchoolRole;
    readonly allBranches: boolean;
    readonly assignedBranchIds: readonly string[];
    readonly isActive: boolean;
}
export interface ExceptionalAccessGrantDto {
    readonly id: string;
    readonly platformAdminId: string;
    readonly schoolId: string;
    readonly reason: string;
    readonly scope: readonly string[];
    readonly status: ExceptionalAccessStatus;
    readonly expiresAt: string;
    readonly grantedAt: string;
    readonly revokedAt: string | null;
}
export interface GrantExceptionalAccessInput {
    readonly schoolId: string;
    readonly reason: string;
    readonly scope: readonly string[];
    readonly durationMinutes: number;
}
//# sourceMappingURL=dtos.d.ts.map