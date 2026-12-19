import crypto from 'node:crypto';
import {
  OperatingShiftDto,
  SchoolHolidayDto,
  SchoolOperationContext,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class OperatingScheduleService {
  private readonly shifts = new Map<string, OperatingShiftDto[]>();
  private readonly holidays = new Map<string, SchoolHolidayDto[]>();

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
  ) {}

  async setShifts(
    ctx: SchoolOperationContext,
    branchId: string | null,
    shifts: Array<{ name: string; startTime: string; endTime: string; isBreak?: boolean }>,
  ): Promise<OperatingShiftDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');

    if (branchId) {
      const branch = this.platformStore.branches.get(branchId);
      if (!branch || branch.schoolId !== ctx.schoolId) {
        throw new TenantAuthorizationError('Branch does not belong to school');
      }
    }

    const stored: OperatingShiftDto[] = shifts.map((s) => ({
      id: `shf_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId,
      name: s.name,
      startTime: s.startTime,
      endTime: s.endTime,
      isBreak: Boolean(s.isBreak),
    }));

    this.shifts.set(`${ctx.schoolId}::${branchId ?? 'SCHOOL'}`, stored);
    return stored;
  }

  getEffectiveShifts(schoolId: string, branchId: string | null = null): OperatingShiftDto[] {
    if (branchId) {
      const branchShifts = this.shifts.get(`${schoolId}::${branchId}`);
      if (branchShifts && branchShifts.length > 0) return branchShifts;
    }
    return this.shifts.get(`${schoolId}::SCHOOL`) ?? [];
  }

  async addHolidayOrSpecialDay(
    ctx: SchoolOperationContext,
    input: {
      branchId?: string | null;
      date: string;
      label: string;
      isSpecialWorkingDay?: boolean;
      customShifts?: Array<{ name: string; startTime: string; endTime: string }> | null;
    },
  ): Promise<SchoolHolidayDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_SCHOOL_SETTINGS');

    const branchId = input.branchId ?? null;
    if (branchId) {
      const branch = this.platformStore.branches.get(branchId);
      if (!branch || branch.schoolId !== ctx.schoolId) {
        throw new TenantAuthorizationError('Branch does not belong to school');
      }
    }

    const holiday: SchoolHolidayDto = {
      id: `hol_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId,
      date: input.date,
      label: input.label,
      isSpecialWorkingDay: Boolean(input.isSpecialWorkingDay),
      customShifts: input.customShifts ?? null,
    };

    const list = this.holidays.get(ctx.schoolId) ?? [];
    list.push(holiday);
    this.holidays.set(ctx.schoolId, list);
    return holiday;
  }

  resolveDaySchedule(
    schoolId: string,
    branchId: string | null,
    date: string,
  ): { isHoliday: boolean; shifts: OperatingShiftDto[] } {
    const all = this.holidays.get(schoolId) ?? [];
    const branchEntry = branchId
      ? all.find((h) => h.branchId === branchId && h.date === date)
      : undefined;
    const schoolEntry = all.find((h) => h.branchId === null && h.date === date);
    const hit = branchEntry ?? schoolEntry;

    if (hit) {
      if (!hit.isSpecialWorkingDay) {
        return { isHoliday: true, shifts: [] };
      }
      const custom = (hit.customShifts ?? []).map((cs) => ({
        id: `spec_${date}_${cs.name}`,
        schoolId,
        branchId,
        name: cs.name,
        startTime: cs.startTime,
        endTime: cs.endTime,
        isBreak: false,
      }));
      return { isHoliday: false, shifts: custom };
    }

    return {
      isHoliday: false,
      shifts: this.getEffectiveShifts(schoolId, branchId).filter((s) => !s.isBreak),
    };
  }
}
