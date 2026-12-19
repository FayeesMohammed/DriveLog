import crypto from 'node:crypto';
import {
  AuditAction,
  DlWaitStatus,
  DocumentRequirementStatus,
  IAuditLogService,
  IOutboxService,
  LLValidityRecordDto,
  LLValidityStatus,
  LicenceApplicationDocumentDto,
  LicenceApplicationDto,
  LicenceApplicationSource,
  LicenceApplicationStatus,
  LicenceApplicationType,
  LicencePipelineSummaryDto,
  LicenceRuleVersionDto,
  PriorityClass,
  SchoolOperationContext,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { LicenceRulesService } from '../phase3-settings/licence-rules.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class LicenceApplicationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LicenceApplicationError';
  }
}

export function getTodayIsoInTimezone(timeZone: string, nowUtc: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(nowUtc); // YYYY-MM-DD
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function diffIsoDays(targetIso: string, baseIso: string): number {
  const [ty, tm, td] = targetIso.split('-').map(Number);
  const [by, bm, bd] = baseIso.split('-').map(Number);
  const tMs = Date.UTC(ty, tm - 1, td);
  const bMs = Date.UTC(by, bm - 1, bd);
  return Math.round((tMs - bMs) / 86_400_000);
}

export class LicenceApplicationService {
  private readonly applications = new Map<string, LicenceApplicationDto>();
  private readonly llRecords = new Map<string, LLValidityRecordDto>();
  private readonly reminderLog = new Set<string>(); // `${llId}::${type}::${leadDays}::${targetDate}`

  constructor(
    private readonly authz: AuthorizationService,
    private readonly settings: SchoolSettingsService,
    private readonly licenceRules: LicenceRulesService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private getRuleVersionOrThrow(
    schoolId: string,
    templateId: string,
    version: number,
  ): LicenceRuleVersionDto {
    const list = this.licenceRules.listVersions(schoolId, templateId);
    const hit = list.find((v) => v.version === version);
    if (!hit) {
      throw new TenantAuthorizationError('Phase 3 LicenceRuleVersion not found in school');
    }
    return hit;
  }

  private computeLlValidityFields(
    schoolId: string,
    branchId: string,
    rule: LicenceRuleVersionDto,
    issueDate: string | null,
    validFrom: string | null,
    explicitValidUntil: string | null,
    nowUtc: Date = new Date(),
  ): {
    validUntil: string | null;
    isDateDerived: boolean;
    validityStatus: LLValidityStatus;
    daysUntilExpiry: number | null;
    dlEligibleFromDate: string | null;
    daysUntilDlEligible: number | null;
    dlWaitStatus: DlWaitStatus;
  } {
    const baseStart = validFrom ?? issueDate;
    if (!baseStart) {
      return {
        validUntil: null,
        isDateDerived: false,
        validityStatus: LLValidityStatus.DATE_REQUIRES_VERIFICATION,
        daysUntilExpiry: null,
        dlEligibleFromDate: null,
        daysUntilDlEligible: null,
        dlWaitStatus: DlWaitStatus.DATE_REQUIRES_VERIFICATION,
      };
    }

    const tz =
      this.settings.resolveSetting<string>(schoolId, 'schoolTimezone', branchId).value ?? 'UTC';
    const todayIso = getTodayIsoInTimezone(tz, nowUtc);

    const isDateDerived = !explicitValidUntil;
    const validUntil = explicitValidUntil ?? addDaysToIsoDate(baseStart, rule.llValidityDays);
    const daysUntilExpiry = diffIsoDays(validUntil, todayIso);
    const maxLead = Math.max(...rule.expiryReminderLeadDays, 30);

    let validityStatus = LLValidityStatus.ACTIVE;
    if (diffIsoDays(baseStart, todayIso) > 0) {
      validityStatus = LLValidityStatus.NOT_YET_VALID;
    } else if (daysUntilExpiry < 0) {
      validityStatus = LLValidityStatus.EXPIRED;
    } else if (daysUntilExpiry === 0) {
      validityStatus = LLValidityStatus.EXPIRING_TODAY;
    } else if (daysUntilExpiry <= maxLead) {
      validityStatus = LLValidityStatus.EXPIRING_SOON;
    }

    const dlEligibleFromDate = addDaysToIsoDate(baseStart, rule.dlWaitAfterLlDays);
    const daysUntilDlEligible = Math.max(0, diffIsoDays(dlEligibleFromDate, todayIso));

    let dlWaitStatus = DlWaitStatus.WAITING;
    if (validityStatus === LLValidityStatus.EXPIRED) {
      dlWaitStatus = DlWaitStatus.EXPIRED_BEFORE_DL;
    } else if (daysUntilDlEligible === 0) {
      dlWaitStatus = DlWaitStatus.ELIGIBLE;
    } else if (daysUntilDlEligible <= Math.max(...rule.waitPeriodEndNotifyDays, 3)) {
      dlWaitStatus = DlWaitStatus.ELIGIBLE_SOON;
    }

    return {
      validUntil,
      isDateDerived,
      validityStatus,
      daysUntilExpiry,
      dlEligibleFromDate,
      daysUntilDlEligible,
      dlWaitStatus,
    };
  }

  /**
   * Direct onboarding for students arriving with existingLicenceStatus = HAS_LL
   * (no fake LEARNER_LICENCE application created).
   */
  async onboardExistingLlValidity(
    ctx: SchoolOperationContext,
    params: {
      branchId: string;
      studentId: string;
      vehicleCategories: readonly string[];
      ruleTemplateId: string;
      ruleVersionNumber: number;
      llNumber?: string | null;
      llDocumentId?: string | null;
      issueDate?: string | null;
      validFrom?: string | null;
      validUntil?: string | null;
      nowUtc?: Date;
    },
  ): Promise<LLValidityRecordDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_LICENCE_APPLICATIONS');

    const rule = this.getRuleVersionOrThrow(
      ctx.schoolId,
      params.ruleTemplateId,
      params.ruleVersionNumber,
    );
    this.licenceRules.markReferenced(ctx.schoolId, params.ruleTemplateId, params.ruleVersionNumber);

    const computed = this.computeLlValidityFields(
      ctx.schoolId,
      params.branchId,
      rule,
      params.issueDate ?? null,
      params.validFrom ?? null,
      params.validUntil ?? null,
      params.nowUtc,
    );

    const record: LLValidityRecordDto = {
      id: `llv_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      studentId: params.studentId,
      licenceApplicationId: null,
      vehicleCategories: [...params.vehicleCategories],
      llNumber: params.llNumber ?? null,
      llDocumentId: params.llDocumentId ?? null,
      issueDate: params.issueDate ?? null,
      validFrom: params.validFrom ?? null,
      validUntil: computed.validUntil,
      licenceRuleVersionId: rule.id,
      isDateDerived: computed.isDateDerived,
      validityStatus: computed.validityStatus,
      daysUntilExpiry: computed.daysUntilExpiry,
      dlEligibleFromDate: computed.dlEligibleFromDate,
      daysUntilDlEligible: computed.daysUntilDlEligible,
      dlWaitStatus: computed.dlWaitStatus,
      recordSource: 'STUDENT_ONBOARDED_HAS_LL',
    };
    this.llRecords.set(record.id, record);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'LL_VALIDITY_CREATED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `llv-create-${record.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'licence-application-service',
      payload: {
        schoolId: ctx.schoolId,
        llValidityRecordId: record.id,
        studentId: params.studentId,
      },
    });

    return record;
  }

  async createApplication(
    ctx: SchoolOperationContext,
    params: {
      branchId: string;
      studentId: string;
      enrollmentId?: string | null;
      requiresLicenceTrack: boolean;
      applicationType: LicenceApplicationType;
      vehicleCategory: string;
      ruleTemplateId: string;
      ruleVersionNumber: number;
      prerequisiteLlRecordId?: string | null;
      source?: LicenceApplicationSource;
    },
  ): Promise<LicenceApplicationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_LICENCE_APPLICATIONS');

    if (!params.requiresLicenceTrack) {
      throw new LicenceApplicationError(
        'Licence tracking not required for this course (requiresLicenceTrack = false)',
      );
    }

    if (params.applicationType === LicenceApplicationType.DRIVING_LICENCE) {
      if (!params.prerequisiteLlRecordId) {
        throw new LicenceApplicationError(
          'DRIVING_LICENCE application requires a linked prerequisiteLlRecordId',
        );
      }
      const ll = this.llRecords.get(params.prerequisiteLlRecordId);
      if (!ll || ll.schoolId !== ctx.schoolId) {
        throw new TenantAuthorizationError('Prerequisite LLValidityRecord not found in school');
      }
    }

    const rule = this.getRuleVersionOrThrow(
      ctx.schoolId,
      params.ruleTemplateId,
      params.ruleVersionNumber,
    );
    this.licenceRules.markReferenced(ctx.schoolId, params.ruleTemplateId, params.ruleVersionNumber);

    const reqCodes =
      params.applicationType === LicenceApplicationType.LEARNER_LICENCE
        ? rule.requiredDocuments.LL
        : rule.requiredDocuments.DL;

    const appId = `lapp_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const initialStatus =
      params.applicationType === LicenceApplicationType.DRIVING_LICENCE
        ? LicenceApplicationStatus.WAITING_LL_PERIOD
        : LicenceApplicationStatus.DRAFT;

    const docs: LicenceApplicationDocumentDto[] = reqCodes.map((code) => ({
      id: `lad_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      licenceApplicationId: appId,
      requiredDocumentCode: code,
      studentDocumentId: null,
      requirementStatus: DocumentRequirementStatus.MISSING,
      waiverReason: null,
    }));

    const app: LicenceApplicationDto = {
      id: appId,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      studentId: params.studentId,
      enrollmentId: params.enrollmentId ?? null,
      applicationType: params.applicationType,
      vehicleCategory: params.vehicleCategory,
      licenceRuleVersionId: rule.id,
      source: params.source ?? LicenceApplicationSource.INTERNAL_WORKFLOW,
      status: initialStatus,
      prerequisiteLlRecordId: params.prerequisiteLlRecordId ?? null,
      rtoOfficeName: null,
      rtoApplicationRef: null,
      rtoSubmissionDate: null,
      rtoAppointmentRef: null,
      rtoAppointmentDate: null,
      governmentFeePaymentRef: null,
      documents: docs,
      history: [
        {
          id: `lsh_${crypto.randomUUID()}`,
          fromStatus: null,
          toStatus: initialStatus,
          changedById: ctx.actor.userId,
          reason: 'Application initialized',
          createdAtUtc: now,
        },
      ],
      createdAtUtc: now,
      updatedAtUtc: now,
    };

    this.applications.set(appId, app);
    return app;
  }

  async linkVerifiedDocument(
    ctx: SchoolOperationContext,
    applicationId: string,
    requiredDocumentCode: string,
    studentDocumentId: string,
  ): Promise<LicenceApplicationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VERIFY_DOCUMENTS');

    const app = this.applications.get(applicationId);
    if (!app || app.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('LicenceApplication not found in school');
    }

    const updatedDocs = app.documents.map((d) =>
      d.requiredDocumentCode === requiredDocumentCode
        ? {
            ...d,
            studentDocumentId,
            requirementStatus: DocumentRequirementStatus.VERIFIED,
          }
        : d,
    );

    const updated: LicenceApplicationDto = {
      ...app,
      documents: updatedDocs,
      updatedAtUtc: new Date().toISOString(),
    };
    this.applications.set(applicationId, updated);
    return updated;
  }

  async transitionStatus(
    ctx: SchoolOperationContext,
    params: {
      applicationId: string;
      toStatus: LicenceApplicationStatus;
      reason?: string | null;
      overrideWaitPeriod?: boolean;
      nowUtc?: Date;
    },
  ): Promise<LicenceApplicationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_LICENCE_APPLICATIONS');

    const app = this.applications.get(params.applicationId);
    if (!app || app.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('LicenceApplication not found in school');
    }

    // Document gate for DOCS_VERIFIED and beyond
    if (
      params.toStatus === LicenceApplicationStatus.DOCS_VERIFIED ||
      params.toStatus === LicenceApplicationStatus.READY_TO_SUBMIT ||
      params.toStatus === LicenceApplicationStatus.SUBMITTED_TO_RTO ||
      params.toStatus === LicenceApplicationStatus.TEST_READY
    ) {
      const unverified = app.documents.filter(
        (d) =>
          d.requirementStatus !== DocumentRequirementStatus.VERIFIED &&
          d.requirementStatus !== DocumentRequirementStatus.WAIVED,
      );
      if (unverified.length > 0) {
        throw new LicenceApplicationError(
          `Cannot transition to ${params.toStatus}: unverified documents (${unverified.map((u) => u.requiredDocumentCode).join(', ')})`,
        );
      }
    }

    // Hard guard for DL TEST_READY / TEST_SCHEDULED
    if (
      app.applicationType === LicenceApplicationType.DRIVING_LICENCE &&
      (params.toStatus === LicenceApplicationStatus.TEST_READY ||
        params.toStatus === LicenceApplicationStatus.TEST_SCHEDULED)
    ) {
      const ll = app.prerequisiteLlRecordId
        ? this.llRecords.get(app.prerequisiteLlRecordId)
        : null;
      if (!ll) {
        throw new LicenceApplicationError('Missing linked LLValidityRecord');
      }
      if (
        ll.validityStatus === LLValidityStatus.EXPIRED ||
        ll.validityStatus === LLValidityStatus.DATE_REQUIRES_VERIFICATION
      ) {
        throw new LicenceApplicationError(
          `Cannot advance DL application to ${params.toStatus}: LL status is ${ll.validityStatus}`,
        );
      }
      if (ll.dlWaitStatus !== DlWaitStatus.ELIGIBLE) {
        if (!params.overrideWaitPeriod) {
          throw new LicenceApplicationError(
            `Cannot advance DL application to ${params.toStatus} before dlEligibleFromDate (${ll.dlEligibleFromDate})`,
          );
        }
        await this.authz.authorize(ctx, 'CAN_OVERRIDE_LICENCE_WAIT_PERIOD');
        if (!params.reason) {
          throw new LicenceApplicationError('Reason is mandatory for wait-period override');
        }
      }
    }

    const now = new Date().toISOString();
    const updated: LicenceApplicationDto = {
      ...app,
      status: params.toStatus,
      history: [
        ...app.history,
        {
          id: `lsh_${crypto.randomUUID()}`,
          fromStatus: app.status,
          toStatus: params.toStatus,
          changedById: ctx.actor.userId,
          reason: params.reason ?? null,
          createdAtUtc: now,
        },
      ],
      updatedAtUtc: now,
    };
    this.applications.set(app.id, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'LICENCE_APPLICATION_STATUS_CHANGED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: app.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `lapp-st-${app.id}-${params.toStatus}-${now}`,
      priority: PriorityClass.NORMAL,
      producer: 'licence-application-service',
      payload: {
        schoolId: ctx.schoolId,
        applicationId: app.id,
        toStatus: params.toStatus,
      },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'LicenceApplication',
      entityId: app.id,
      afterMetadata: { fromStatus: app.status, toStatus: params.toStatus },
      reason: params.reason ?? null,
    });

    return updated;
  }

  /**
   * Idempotent reminder dispatcher for LL expiry (30/15/7/1/0) and DL wait period (3/0).
   */
  async dispatchScheduledReminders(
    ctx: SchoolOperationContext,
    ruleTemplateId: string,
    ruleVersionNumber: number,
    nowUtc: Date = new Date(),
  ): Promise<number> {
    assertSchoolContext(ctx);
    const rule = this.getRuleVersionOrThrow(ctx.schoolId, ruleTemplateId, ruleVersionNumber);
    let dispatched = 0;

    for (const ll of this.llRecords.values()) {
      if (ll.schoolId !== ctx.schoolId) continue;

      const recomputed = this.computeLlValidityFields(
        ctx.schoolId,
        ll.branchId,
        rule,
        ll.issueDate,
        ll.validFrom,
        ll.validUntil,
        nowUtc,
      );

      if (recomputed.validUntil && recomputed.daysUntilExpiry !== null) {
        if (recomputed.daysUntilExpiry < 0) {
          const key = `${ll.id}::LL_EXPIRED::0::${recomputed.validUntil}`;
          if (!this.reminderLog.has(key)) {
            this.reminderLog.add(key);
            await this.outbox.enqueueInTransaction(null, {
              eventType: 'LL_EXPIRED',
              schemaVersion: 1,
              schoolId: ctx.schoolId,
              branchId: ll.branchId,
              correlationId: ctx.correlationId,
              idempotencyKey: key,
              priority: PriorityClass.NORMAL,
              producer: 'licence-application-service',
              payload: { schoolId: ctx.schoolId, llValidityRecordId: ll.id },
            });
            dispatched += 1;
          }
        } else if (rule.expiryReminderLeadDays.includes(recomputed.daysUntilExpiry)) {
          const key = `${ll.id}::LL_EXPIRY::${recomputed.daysUntilExpiry}::${recomputed.validUntil}`;
          if (!this.reminderLog.has(key)) {
            this.reminderLog.add(key);
            await this.outbox.enqueueInTransaction(null, {
              eventType: 'LL_EXPIRY_WARNING',
              schemaVersion: 1,
              schoolId: ctx.schoolId,
              branchId: ll.branchId,
              correlationId: ctx.correlationId,
              idempotencyKey: key,
              priority: PriorityClass.NORMAL,
              producer: 'licence-application-service',
              payload: {
                schoolId: ctx.schoolId,
                llValidityRecordId: ll.id,
                leadDays: recomputed.daysUntilExpiry,
              },
            });
            dispatched += 1;
          }
        }
      }

      if (recomputed.dlEligibleFromDate && recomputed.daysUntilDlEligible !== null) {
        if (recomputed.daysUntilDlEligible === 0) {
          const key = `${ll.id}::DL_WAIT_COMPLETE::0::${recomputed.dlEligibleFromDate}`;
          if (!this.reminderLog.has(key)) {
            this.reminderLog.add(key);
            await this.outbox.enqueueInTransaction(null, {
              eventType: 'DL_WAIT_PERIOD_COMPLETE',
              schemaVersion: 1,
              schoolId: ctx.schoolId,
              branchId: ll.branchId,
              correlationId: ctx.correlationId,
              idempotencyKey: key,
              priority: PriorityClass.NORMAL,
              producer: 'licence-application-service',
              payload: { schoolId: ctx.schoolId, llValidityRecordId: ll.id },
            });
            dispatched += 1;
          }
        } else if (rule.waitPeriodEndNotifyDays.includes(recomputed.daysUntilDlEligible)) {
          const key = `${ll.id}::DL_WAIT_ENDING::${recomputed.daysUntilDlEligible}::${recomputed.dlEligibleFromDate}`;
          if (!this.reminderLog.has(key)) {
            this.reminderLog.add(key);
            await this.outbox.enqueueInTransaction(null, {
              eventType: 'DL_WAIT_PERIOD_ENDING',
              schemaVersion: 1,
              schoolId: ctx.schoolId,
              branchId: ll.branchId,
              correlationId: ctx.correlationId,
              idempotencyKey: key,
              priority: PriorityClass.NORMAL,
              producer: 'licence-application-service',
              payload: {
                schoolId: ctx.schoolId,
                llValidityRecordId: ll.id,
                leadDays: recomputed.daysUntilDlEligible,
              },
            });
            dispatched += 1;
          }
        }
      }
    }

    return dispatched;
  }

  async getPipeline(
    ctx: SchoolOperationContext,
    applicationType: LicenceApplicationType,
    branchId?: string | null,
  ): Promise<LicencePipelineSummaryDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_LICENCE_APPLICATIONS');

    const apps = [...this.applications.values()].filter(
      (a) =>
        a.schoolId === ctx.schoolId &&
        a.applicationType === applicationType &&
        (!branchId || a.branchId === branchId),
    );
    const stageCounts: Record<string, number> = {};
    for (const a of apps) {
      stageCounts[a.status] = (stageCounts[a.status] ?? 0) + 1;
    }
    return {
      applicationType,
      stageCounts,
      applications: apps,
    };
  }

  getApplicationById(schoolId: string, applicationId: string): LicenceApplicationDto | null {
    const app = this.applications.get(applicationId);
    if (!app || app.schoolId !== schoolId) return null;
    return app;
  }

  getLlValidityRecordById(schoolId: string, recordId: string): LLValidityRecordDto | null {
    const ll = this.llRecords.get(recordId);
    if (!ll || ll.schoolId !== schoolId) return null;
    return ll;
  }

  listLlValidityRecords(schoolId: string, branchId?: string | null): LLValidityRecordDto[] {
    return [...this.llRecords.values()].filter(
      (ll) => ll.schoolId === schoolId && (!branchId || ll.branchId === branchId),
    );
  }
}
