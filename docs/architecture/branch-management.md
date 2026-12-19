# Branch Management

- Every `Branch` belongs to exactly one `School` and exposes a unique `(id, schoolId)` key for composite foreign keys.
- At most one headquarters branch per school is enforced by partial unique index `Branch_one_hq_per_school_idx`.
- Branch deletion is blocked while operational dependencies exist (`BranchDependencyError`).
- Inactive branches cannot receive new operational activity (`assertBranchActiveForNewActivity`).
- Cross-branch access is modeled explicitly via `BranchAssignment` or `SchoolMembership.allBranches`, never by duplicating user/student/instructor records.
- `OperationContext.branchRequirement` is `MANDATORY` for branch-specific ops, `OPTIONAL` for school-wide ops, and `ABSENT` for platform ops.
