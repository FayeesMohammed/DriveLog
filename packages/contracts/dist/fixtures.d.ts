import { PlatformRole, Provenance } from './enums.js';
import { BranchOperationContext, PlatformOperationContext, SchoolOperationContext } from './context.js';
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
export declare function createMultiSchoolTestFixtures(): MultiSchoolTestFixtures;
//# sourceMappingURL=fixtures.d.ts.map