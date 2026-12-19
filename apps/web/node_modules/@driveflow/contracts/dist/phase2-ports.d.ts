import { OperationContext, SchoolOperationContext } from './context.js';
import { BranchRestrictionMode, GuardianLinkFlag, ProfileType, ScopeKind, SoDRuleKey } from './enums.js';
export interface EffectivePermissionGrant {
    readonly permission: string;
    readonly scopeKind: ScopeKind;
    readonly branchRestriction: BranchRestrictionMode;
    readonly allowedBranchIds: readonly string[];
    readonly source: 'ROLE' | 'DIRECT_GRANT' | 'BASELINE';
}
export interface ScopePredicate {
    readonly schoolId: string;
    readonly scopeKind: ScopeKind;
    readonly branchIds: readonly string[] | null;
    readonly ownProfileId?: string | null;
    readonly assignedStudentIds?: readonly string[];
    readonly linkedStudentIds?: readonly string[];
}
export interface ResourcePolicy<TResource = unknown> {
    readonly resourceType: string;
    authorize(ctx: OperationContext, permission: string, resource: TResource): Promise<boolean>;
}
export interface IAuthorizationService {
    authorize(ctx: OperationContext, permission: string, resource?: {
        type: string;
        data: unknown;
    }): Promise<void>;
    can(ctx: OperationContext, permission: string, resource?: {
        type: string;
        data: unknown;
    }): Promise<boolean>;
    scopeFilter(ctx: OperationContext, permission: string): Promise<ScopePredicate>;
    registerResourcePolicy(policy: ResourcePolicy): void;
}
export interface IScopeResolver {
    resolveScope(params: {
        ctx: SchoolOperationContext;
        permission: string;
        grant: EffectivePermissionGrant;
    }): Promise<ScopePredicate>;
}
export interface ISeparationOfDutiesService {
    assertSeparationOfDuties(params: {
        ctx: OperationContext;
        ruleKey: SoDRuleKey;
        initiatorId: string;
        approverId: string;
        concernedSubjectId?: string | null;
        collectorId?: string | null;
    }): Promise<{
        waived: boolean;
        waiverId: string | null;
    }>;
}
export interface SearchResultItem {
    readonly type: string;
    readonly id: string;
    readonly title: string;
    readonly subtitle: string | null;
    readonly maskedIdentifier: string | null;
    readonly branchId: string | null;
}
export interface ISearchProvider {
    readonly type: string;
    readonly requiredPermission: string;
    search(params: {
        ctx: SchoolOperationContext;
        query: string;
        scope: ScopePredicate;
        page: number;
        pageSize: number;
    }): Promise<{
        items: readonly SearchResultItem[];
        total: number;
    }>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 7)
 */
export interface IAssignmentLookupPort {
    getAssignedStudentIds(params: {
        schoolId: string;
        instructorUserId: string;
    }): Promise<readonly string[]>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 6)
 */
export interface IGuardianLinkLookupPort {
    getLinkedStudents(params: {
        schoolId: string;
        guardianUserId: string;
        requiredFlag?: GuardianLinkFlag;
    }): Promise<readonly {
        studentId: string;
        enabled: boolean;
        flags: readonly GuardianLinkFlag[];
    }[]>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 17)
 */
export interface IOtpDeliveryPort {
    sendOtp(params: {
        schoolId: string;
        identifier: string;
        code: string;
        purpose: string;
        correlationId: string;
    }): Promise<{
        accepted: boolean;
    }>;
}
/**
 * PENDING_INTEGRATION (Owned by Phase 17)
 */
export interface IInvitationDeliveryPort {
    sendInvitation(params: {
        schoolId: string;
        recipientIdentifier: string;
        invitationToken: string;
        roleSummary: string;
        correlationId: string;
    }): Promise<{
        accepted: boolean;
    }>;
}
export interface UserProfileLinkDto {
    readonly userId: string;
    readonly schoolId: string;
    readonly profileType: ProfileType;
    readonly profileId: string;
}
//# sourceMappingURL=phase2-ports.d.ts.map