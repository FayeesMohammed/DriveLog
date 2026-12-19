import { OperatingShiftDto, SchoolHolidayDto, SchoolOperationContext } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class OperatingScheduleService {
    private readonly platformStore;
    private readonly authz;
    private readonly shifts;
    private readonly holidays;
    constructor(platformStore: PlatformStore, authz: AuthorizationService);
    setShifts(ctx: SchoolOperationContext, branchId: string | null, shifts: Array<{
        name: string;
        startTime: string;
        endTime: string;
        isBreak?: boolean;
    }>): Promise<OperatingShiftDto[]>;
    getEffectiveShifts(schoolId: string, branchId?: string | null): OperatingShiftDto[];
    addHolidayOrSpecialDay(ctx: SchoolOperationContext, input: {
        branchId?: string | null;
        date: string;
        label: string;
        isSpecialWorkingDay?: boolean;
        customShifts?: Array<{
            name: string;
            startTime: string;
            endTime: string;
        }> | null;
    }): Promise<SchoolHolidayDto>;
    resolveDaySchedule(schoolId: string, branchId: string | null, date: string): {
        isHoliday: boolean;
        shifts: OperatingShiftDto[];
    };
}
//# sourceMappingURL=operating-schedule.service.d.ts.map