import {
  ISettingsService,
  SettingScope,
} from '@driveflow/contracts';
import { PlatformStore } from '../platform/platform-admin.service.js';
import { TenantAuthorizationError } from '../tenant/tenant-context.service.js';

interface StoredSetting {
  scope: SettingScope;
  schoolId: string | null;
  branchId: string | null;
  key: string;
  value: unknown;
  allowBranchOverride: boolean;
}

/**
 * Settings foundation implementing Platform -> School -> Branch override precedence.
 */
export class SettingsService implements ISettingsService {
  private readonly settings = new Map<string, StoredSetting>();

  constructor(private readonly store: PlatformStore) {}

  private makeKey(
    scope: SettingScope,
    schoolId: string | null,
    branchId: string | null,
    key: string,
  ): string {
    return `${scope}::${schoolId ?? 'null'}::${branchId ?? 'null'}::${key}`;
  }

  setSetting(params: {
    scope: SettingScope;
    schoolId?: string | null;
    branchId?: string | null;
    key: string;
    value: unknown;
    allowBranchOverride?: boolean;
  }): void {
    const schoolId = params.schoolId ?? null;
    const branchId = params.branchId ?? null;

    if (params.scope === SettingScope.BRANCH) {
      if (!schoolId || !branchId) {
        throw new TenantAuthorizationError('Branch setting requires schoolId and branchId');
      }
      const branch = this.store.branches.get(branchId);
      if (!branch || branch.schoolId !== schoolId) {
        throw new TenantAuthorizationError('Branch does not belong to school');
      }
    }

    this.settings.set(
      this.makeKey(params.scope, schoolId, branchId, params.key),
      {
        scope: params.scope,
        schoolId,
        branchId,
        key: params.key,
        value: params.value,
        allowBranchOverride: params.allowBranchOverride ?? true,
      },
    );
  }

  async getEffectiveSetting<T = unknown>(params: {
    key: string;
    schoolId?: string | null;
    branchId?: string | null;
  }): Promise<{ value: T | null; resolvedScope: SettingScope | null }> {
    const schoolId = params.schoolId ?? null;
    const branchId = params.branchId ?? null;

    if (schoolId && branchId) {
      const branch = this.store.branches.get(branchId);
      if (!branch || branch.schoolId !== schoolId) {
        throw new TenantAuthorizationError('Cross-school branch setting lookup denied');
      }
      const branchSetting = this.settings.get(
        this.makeKey(SettingScope.BRANCH, schoolId, branchId, params.key),
      );
      if (branchSetting) {
        return { value: branchSetting.value as T, resolvedScope: SettingScope.BRANCH };
      }
    }

    if (schoolId) {
      const schoolSetting = this.settings.get(
        this.makeKey(SettingScope.SCHOOL, schoolId, null, params.key),
      );
      if (schoolSetting) {
        return { value: schoolSetting.value as T, resolvedScope: SettingScope.SCHOOL };
      }
    }

    const platformSetting = this.settings.get(
      this.makeKey(SettingScope.PLATFORM, null, null, params.key),
    );
    if (platformSetting) {
      return { value: platformSetting.value as T, resolvedScope: SettingScope.PLATFORM };
    }

    return { value: null, resolvedScope: null };
  }
}
