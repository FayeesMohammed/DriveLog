import { IAuditLogService, IIdempotencyService, IOutboxService, LegacyStudentMigrationRow, MigrationBatchDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { StudentProfileService } from '../phase6-students/student.service.js';
import { EntitlementLedgerService } from '../phase9-scheduling/entitlement-ledger.service.js';
import { LicenceApplicationService } from '../phase13-licence/licence-application.service.js';
import { Phase15FinanceService } from '../phase15-finance/finance.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class MigrationError extends Error {
    constructor(message: string);
}
export declare class Phase20MigrationService {
    private readonly platformStore;
    private readonly authz;
    private readonly students;
    private readonly ledger;
    private readonly licenceApps;
    private readonly finance;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly batches;
    private readonly committedLegacyRefs;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, students: StudentProfileService, ledger: EntitlementLedgerService, licenceApps: LicenceApplicationService, finance: Phase15FinanceService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    stageAndPreviewBatch(ctx: SchoolOperationContext, input: {
        branchId: string;
        rows: readonly LegacyStudentMigrationRow[];
    }): Promise<MigrationBatchDto>;
    commitBatch(ctx: SchoolOperationContext, input: {
        migrationBatchId: string;
        ruleTemplateId: string;
        ruleVersionNumber: number;
        acknowledgeWarnings?: boolean;
        idempotencyKey: string;
    }): Promise<MigrationBatchDto>;
    rollbackBatch(ctx: SchoolOperationContext, migrationBatchId: string): Promise<MigrationBatchDto>;
}
//# sourceMappingURL=migration.service.d.ts.map