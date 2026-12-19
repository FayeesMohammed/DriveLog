import crypto from 'node:crypto';
import {
  AuditAction,
  BillingTreatment,
  EntitlementTreatment,
  IAuditLogService,
  InstructorPayEligibility,
  IOutboxService,
  OutcomeMatrixRuleDto,
  PriorityClass,
  SchoolOperationContext,
  SessionOutcomeCode,
  SessionOutcomeMatrixVersionDto,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { assertSchoolContext } from '../tenant/tenant-context.service.js';

export const DEFAULT_OUTCOME_MATRIX_RULES: readonly OutcomeMatrixRuleDto[] = [
  {
    outcomeCode: SessionOutcomeCode.COMPLETED,
    entitlementTreatment: EntitlementTreatment.CONSUME_FULL,
    billingTreatment: BillingTreatment.STANDARD,
    instructorPayEligible: InstructorPayEligibility.YES,
  },
  {
    outcomeCode: SessionOutcomeCode.PARTIAL,
    entitlementTreatment: EntitlementTreatment.CONSUME_HALF,
    billingTreatment: BillingTreatment.PRORATED,
    instructorPayEligible: InstructorPayEligibility.PRORATED,
  },
  {
    outcomeCode: SessionOutcomeCode.INTERRUPTED,
    entitlementTreatment: EntitlementTreatment.ADMIN_REVIEW,
    billingTreatment: BillingTreatment.PRORATED,
    instructorPayEligible: InstructorPayEligibility.PRORATED,
  },
  {
    outcomeCode: SessionOutcomeCode.NO_SHOW,
    entitlementTreatment: EntitlementTreatment.CONSUME_FULL,
    billingTreatment: BillingTreatment.STANDARD,
    instructorPayEligible: InstructorPayEligibility.FULL,
  },
  {
    outcomeCode: SessionOutcomeCode.CANCELLED_ON_TIME,
    entitlementTreatment: EntitlementTreatment.RELEASE,
    billingTreatment: BillingTreatment.NO_EXTRA_CHARGE,
    instructorPayEligible: InstructorPayEligibility.NO,
  },
  {
    outcomeCode: SessionOutcomeCode.CANCELLED_LATE,
    entitlementTreatment: EntitlementTreatment.CONSUME_FULL,
    billingTreatment: BillingTreatment.STANDARD,
    instructorPayEligible: InstructorPayEligibility.NONE,
  },
];

export class SessionOutcomeMatrixService {
  private readonly versions = new Map<string, SessionOutcomeMatrixVersionDto[]>();

  constructor(
    private readonly authz: AuthorizationService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  getActiveVersion(schoolId: string): SessionOutcomeMatrixVersionDto {
    const list = this.versions.get(schoolId);
    if (!list || list.length === 0) {
      return {
        id: `omv_default_${schoolId}`,
        schoolId,
        version: 1,
        isReferenced: false,
        rules: [...DEFAULT_OUTCOME_MATRIX_RULES],
        createdBy: 'system',
        createdAt: '1970-01-01T00:00:00.000Z',
      };
    }
    return list[list.length - 1];
  }

  getVersion(schoolId: string, version: number): SessionOutcomeMatrixVersionDto | null {
    const list = this.versions.get(schoolId) ?? [];
    return list.find((v) => v.version === version) ?? null;
  }

  markReferenced(schoolId: string, version: number): void {
    const list = this.versions.get(schoolId);
    if (!list) return;
    const idx = list.findIndex((v) => v.version === version);
    if (idx !== -1) {
      list[idx] = { ...list[idx], isReferenced: true };
    }
  }

  async publishNewVersion(
    ctx: SchoolOperationContext,
    rules: readonly OutcomeMatrixRuleDto[],
  ): Promise<SessionOutcomeMatrixVersionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');

    const list = this.versions.get(ctx.schoolId) ?? [];
    const nextVersion = list.length === 0 ? 1 : list[list.length - 1].version + 1;

    const created: SessionOutcomeMatrixVersionDto = {
      id: `omv_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      version: nextVersion,
      isReferenced: false,
      rules: [...rules],
      createdBy: ctx.actor.userId,
      createdAt: new Date().toISOString(),
    };
    list.push(created);
    this.versions.set(ctx.schoolId, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'OUTCOME_MATRIX_UPDATED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `outcome-matrix-${ctx.schoolId}-v${nextVersion}`,
      priority: PriorityClass.NORMAL,
      producer: 'outcome-matrix-service',
      payload: { schoolId: ctx.schoolId, version: nextVersion },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.CRITICAL_CONFIG_CHANGED,
      entityType: 'SessionOutcomeMatrixVersion',
      entityId: created.id,
      afterMetadata: { version: nextVersion },
    });

    return created;
  }
}
