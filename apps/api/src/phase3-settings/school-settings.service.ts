import crypto from 'node:crypto';
import {
  AuditAction,
  BranchOperationContext,
  IAuditLogService,
  IOutboxService,
  PriorityClass,
  ResolvedSetting,
  SchoolOperationContext,
  SETTING_DEF_BY_KEY,
  PHASE3_SETTING_DEFINITIONS,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertBranchContext,
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class SettingsValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SettingsValidationError';
  }
}

interface StoredSchoolSettingEntry {
  key: string;
  value: unknown;
  version: number;
  updatedAt: string;
  isStarterDefault: boolean;
  confirmedBy: string | null;
  confirmedAt: string | null;
}

interface StoredBranchOverrideEntry {
  key: string;
  value: unknown;
  version: number;
  updatedAt: string;
}

export class SchoolSettingsService {
  private readonly schoolSettings = new Map<string, Map<string, StoredSchoolSettingEntry>>();
  private readonly branchOverrides = new Map<string, Map<string, StoredBranchOverrideEntry>>();

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private validateSettingValue(key: string, value: unknown): void {
    const def = SETTING_DEF_BY_KEY.get(key);
    if (!def) {
      throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
    }
    if (key === 'reviewRequestUrl' && value !== null) {
      if (typeof value !== 'string' || !value.startsWith('https://')) {
        throw new SettingsValidationError('reviewRequestUrl must be a valid HTTPS URL or null');
      }
    }
    if (key === 'schoolTimezone' && typeof value === 'string') {
      try {
        Intl.DateTimeFormat('en-US', { timeZone: value });
      } catch {
        throw new SettingsValidationError(`Invalid IANA timezone: ${value}`);
      }
    }
  }

  async updateSchoolSettings(
    ctx: SchoolOperationContext,
    updates: Record<string, unknown>,
  ): Promise<ResolvedSetting[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');

    let map = this.schoolSettings.get(ctx.schoolId);
    if (!map) {
      map = new Map();
      this.schoolSettings.set(ctx.schoolId, map);
    }

    const now = new Date().toISOString();
    const keys = Object.keys(updates);

    for (const key of keys) {
      const val = updates[key];
      this.validateSettingValue(key, val);
      const prev = map.get(key);
      map.set(key, {
        key,
        value: val,
        version: (prev?.version ?? 0) + 1,
        updatedAt: now,
        isStarterDefault: false,
        confirmedBy: ctx.actor.userId,
        confirmedAt: now,
      });
    }

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'SCHOOL_SETTINGS_UPDATED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `school-settings-${ctx.schoolId}-${crypto.randomUUID()}`,
      priority: PriorityClass.NORMAL,
      producer: 'school-settings-service',
      payload: { schoolId: ctx.schoolId, keys },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.CRITICAL_CONFIG_CHANGED,
      entityType: 'SchoolSetting',
      entityId: ctx.schoolId,
      afterMetadata: { keys },
    });

    return keys.map((k) => this.resolveSetting(ctx.schoolId, k, null));
  }

  async setBranchOverride(
    ctx: BranchOperationContext,
    updates: Record<string, unknown>,
  ): Promise<ResolvedSetting[]> {
    assertBranchContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');

    const branch = this.platformStore.branches.get(ctx.branchId);
    if (!branch || branch.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Branch does not belong to school');
    }

    const compositeKey = `${ctx.schoolId}::${ctx.branchId}`;
    let map = this.branchOverrides.get(compositeKey);
    if (!map) {
      map = new Map();
      this.branchOverrides.set(compositeKey, map);
    }

    const now = new Date().toISOString();
    const keys = Object.keys(updates);

    for (const key of keys) {
      const def = SETTING_DEF_BY_KEY.get(key);
      if (!def) {
        throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
      }
      if (!def.allowBranchOverride) {
        throw new SettingsValidationError(
          `Setting '${key}' does not allow branch-level overrides`,
        );
      }
      const val = updates[key];
      this.validateSettingValue(key, val);
      const prev = map.get(key);
      map.set(key, {
        key,
        value: val,
        version: (prev?.version ?? 0) + 1,
        updatedAt: now,
      });
    }

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'BRANCH_SETTINGS_OVERRIDDEN',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: ctx.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `branch-settings-${ctx.branchId}-${crypto.randomUUID()}`,
      priority: PriorityClass.NORMAL,
      producer: 'school-settings-service',
      payload: { schoolId: ctx.schoolId, branchId: ctx.branchId, keys },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.CRITICAL_CONFIG_CHANGED,
      entityType: 'BranchSettingOverride',
      entityId: ctx.branchId,
      afterMetadata: { keys },
    });

    return keys.map((k) => this.resolveSetting(ctx.schoolId, k, ctx.branchId));
  }

  resolveSetting<T = unknown>(
    schoolId: string,
    key: string,
    branchId: string | null = null,
  ): ResolvedSetting<T> {
    const def = SETTING_DEF_BY_KEY.get(key);
    if (!def) {
      throw new SettingsValidationError(`Unknown Phase 3 setting key: ${key}`);
    }

    if (branchId) {
      const branch = this.platformStore.branches.get(branchId);
      if (!branch || branch.schoolId !== schoolId) {
        throw new TenantAuthorizationError('Cross-school branch setting lookup denied');
      }
      if (def.allowBranchOverride) {
        const branchMap = this.branchOverrides.get(`${schoolId}::${branchId}`);
        const ov = branchMap?.get(key);
        if (ov) {
          return {
            key,
            value: ov.value as T,
            scope: 'BRANCH',
            version: ov.version,
            updatedAt: ov.updatedAt,
            isStarterDefault: false,
            confirmBeforeGoingLive: false,
          };
        }
      }
    }

    const schoolEntry = this.schoolSettings.get(schoolId)?.get(key);
    if (schoolEntry) {
      return {
        key,
        value: schoolEntry.value as T,
        scope: 'SCHOOL',
        version: schoolEntry.version,
        updatedAt: schoolEntry.updatedAt,
        isStarterDefault: schoolEntry.isStarterDefault,
        confirmBeforeGoingLive:
          schoolEntry.isStarterDefault && def.isStarterDefaultLegalConfirm,
      };
    }

    // Special rule: rescheduleCutoffMinutes defaults to cancellationCutoffMinutes if unset
    if (key === 'rescheduleCutoffMinutes') {
      const cancelResolved = this.resolveSetting<number>(
        schoolId,
        'cancellationCutoffMinutes',
        branchId,
      );
      return {
        key,
        value: cancelResolved.value as unknown as T,
        scope: cancelResolved.scope,
        version: cancelResolved.version,
        updatedAt: cancelResolved.updatedAt,
        isStarterDefault: cancelResolved.isStarterDefault,
        confirmBeforeGoingLive: false,
      };
    }

    return {
      key,
      value: def.starterDefault as T,
      scope: 'STARTER_DEFAULT',
      version: 0,
      updatedAt: '1970-01-01T00:00:00.000Z',
      isStarterDefault: true,
      confirmBeforeGoingLive: def.isStarterDefaultLegalConfirm,
    };
  }

  resolveAll(schoolId: string, branchId: string | null = null): ResolvedSetting[] {
    return PHASE3_SETTING_DEFINITIONS.map((d) =>
      this.resolveSetting(schoolId, d.key, branchId),
    );
  }
}
