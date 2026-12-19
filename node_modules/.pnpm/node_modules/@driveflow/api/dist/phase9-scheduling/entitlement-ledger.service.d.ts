import { EntitlementGrantDto, EntitlementLedgerEntryDto, IAuditLogService, IIdempotencyService, IOutboxService, SchoolOperationContext, SessionOutcomeCode } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SessionOutcomeMatrixService } from '../phase3-settings/outcome-matrix.service.js';
export declare class EntitlementError extends Error {
    constructor(message: string);
}
export declare class EntitlementLedgerService {
    private readonly authz;
    private readonly outcomeMatrix;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly grants;
    private readonly ledger;
    private readonly bookingReservations;
    constructor(authz: AuthorizationService, outcomeMatrix: SessionOutcomeMatrixService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    private recomputeGrant;
    allocateFromSnapshot(ctx: SchoolOperationContext, params: {
        studentId: string;
        enrollmentId?: string | null;
        purchaseId?: string | null;
        totalCredits: number;
        validityDays: number;
        asOfDate?: Date;
    }): Promise<EntitlementGrantDto>;
    reserveCredit(ctx: SchoolOperationContext, params: {
        grantId: string;
        bookingId: string;
        bookingAtUtc: string;
    }): Promise<EntitlementGrantDto>;
    releaseReservation(ctx: SchoolOperationContext, bookingId: string, reason: string): Promise<EntitlementGrantDto | null>;
    /**
     * Consumes or releases reserved credit based on Phase 10 outcome + Phase 3 outcome matrix.
     */
    applyPhase10Outcome(ctx: SchoolOperationContext, bookingId: string, outcomeCode: SessionOutcomeCode): Promise<EntitlementGrantDto | null>;
    /**
     * Phase 20 Migration Adjustment Contract (F-30):
     * Imports opening balances (e.g., 20 purchased - 7 consumed = 13 remaining)
     * without fabricating historical bookings or payable instructor work.
     */
    applyMigrationAdjustment(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        migrationBatchId: string;
        sourceRef: string;
        studentId: string;
        enrollmentId?: string | null;
        purchasedCredits: number;
        previouslyConsumedCredits: number;
        validUntilUtc: string;
    }): Promise<EntitlementGrantDto>;
    getGrant(schoolId: string, grantId: string): EntitlementGrantDto | null;
    getLedgerForGrant(schoolId: string, grantId: string): EntitlementLedgerEntryDto[];
}
//# sourceMappingURL=entitlement-ledger.service.d.ts.map