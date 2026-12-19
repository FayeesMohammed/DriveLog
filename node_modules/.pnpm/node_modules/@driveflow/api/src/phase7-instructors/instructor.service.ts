import crypto from 'node:crypto';
import {
  AuditAction,
  EmploymentType,
  IAssignmentLookupPort,
  IAuditLogService,
  IOutboxService,
  ISearchProvider,
  InstructorAvailabilityDto,
  InstructorGender,
  InstructorHandoverDto,
  InstructorLeaveRequestDto,
  InstructorOperationalStatus,
  InstructorProfileDto,
  InstructorQualificationDto,
  InstructorShiftDto,
  LeaveRequestStatus,
  PriorityClass,
  QualificationVerificationStatus,
  SchoolOperationContext,
  ScopePredicate,
  SearchResultItem,
  StudentInstructorAssignmentDto,
  TransmissionType,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class InstructorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InstructorError';
  }
}

export class InstructorService implements IAssignmentLookupPort {
  private readonly instructors = new Map<string, InstructorProfileDto>();
  private readonly qualifications = new Map<string, InstructorQualificationDto[]>();
  private readonly assignments: StudentInstructorAssignmentDto[] = [];
  private readonly handovers: InstructorHandoverDto[] = [];
  private readonly shifts = new Map<string, InstructorShiftDto[]>();
  private readonly leaves = new Map<string, InstructorLeaveRequestDto[]>();

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private validateBranches(schoolId: string, branchIds: readonly string[]): void {
    for (const bid of branchIds) {
      const b = this.platformStore.branches.get(bid);
      if (!b || b.schoolId !== schoolId) {
        throw new TenantAuthorizationError(`Branch ${bid} does not belong to school`);
      }
    }
  }

  async createInstructor(
    ctx: SchoolOperationContext,
    input: {
      userId: string;
      employeeId: string;
      fullName: string;
      branchIds: readonly string[];
      joiningDate: string;
      employmentType?: EmploymentType;
      gender?: InstructorGender | null;
      vehicleCategoriesTaught: readonly string[];
      licenceCategoriesTaught?: readonly string[];
      transmissionsTaught: readonly TransmissionType[];
      languagesSpoken?: readonly string[];
    },
  ): Promise<InstructorProfileDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_CREATE_INSTRUCTORS');
    this.validateBranches(ctx.schoolId, input.branchIds);

    const now = new Date().toISOString();
    const profile: InstructorProfileDto = {
      id: `inst_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      userId: input.userId,
      employeeId: input.employeeId,
      fullName: input.fullName.trim(),
      branchIds: [...input.branchIds],
      joiningDate: input.joiningDate,
      employmentType: input.employmentType ?? EmploymentType.FULL_TIME,
      operationalStatus: InstructorOperationalStatus.ACTIVE,
      gender: input.gender ?? null,
      vehicleCategoriesTaught: [...input.vehicleCategoriesTaught],
      licenceCategoriesTaught: [...(input.licenceCategoriesTaught ?? [])],
      transmissionsTaught: [...input.transmissionsTaught],
      languagesSpoken: [...(input.languagesSpoken ?? ['en'])],
      createdAt: now,
      updatedAt: now,
    };
    this.instructors.set(profile.id, profile);
    return profile;
  }

  async addQualification(
    ctx: SchoolOperationContext,
    params: {
      instructorId: string;
      name: string;
      certificateNumber: string;
      issuingAuthority: string;
      licenceCategoryCode?: string | null;
      issueDate: string;
      expiryDate: string;
      isMandatory?: boolean;
      fileRef?: string | null;
    },
  ): Promise<InstructorQualificationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_EDIT_INSTRUCTORS');
    const inst = this.instructors.get(params.instructorId);
    if (!inst || inst.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Instructor not found in school');
    }

    const qual: InstructorQualificationDto = {
      id: `qual_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      instructorId: inst.id,
      name: params.name,
      certificateNumber: params.certificateNumber,
      issuingAuthority: params.issuingAuthority,
      licenceCategoryCode: params.licenceCategoryCode ?? null,
      issueDate: params.issueDate,
      expiryDate: params.expiryDate,
      isMandatory: params.isMandatory ?? true,
      verificationStatus: QualificationVerificationStatus.PENDING,
      fileRef: params.fileRef ?? null,
      verifiedBy: null,
    };
    const list = this.qualifications.get(inst.id) ?? [];
    list.push(qual);
    this.qualifications.set(inst.id, list);
    return qual;
  }

  async verifyQualification(
    ctx: SchoolOperationContext,
    instructorId: string,
    qualificationId: string,
    status: QualificationVerificationStatus,
  ): Promise<InstructorQualificationDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VERIFY_INSTRUCTOR_QUALIFICATIONS');

    const list = this.qualifications.get(instructorId) ?? [];
    const idx = list.findIndex((q) => q.id === qualificationId && q.schoolId === ctx.schoolId);
    if (idx === -1) throw new TenantAuthorizationError('Qualification not found');

    const updated: InstructorQualificationDto = {
      ...list[idx],
      verificationStatus: status,
      verifiedBy: ctx.actor.userId,
    };
    list[idx] = updated;
    return updated;
  }

  async assignPrimaryInstructor(
    ctx: SchoolOperationContext,
    params: { studentId: string; instructorId: string; startDate: string; reason?: string | null },
  ): Promise<StudentInstructorAssignmentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_INSTRUCTOR_ASSIGNMENTS');

    const inst = this.instructors.get(params.instructorId);
    if (!inst || inst.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Instructor not found in school');
    }

    for (let i = 0; i < this.assignments.length; i += 1) {
      const a = this.assignments[i];
      if (a.schoolId === ctx.schoolId && a.studentId === params.studentId && a.isActive) {
        this.assignments[i] = { ...a, isActive: false, endDate: params.startDate };
      }
    }

    const created: StudentInstructorAssignmentDto = {
      id: `asg_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      studentId: params.studentId,
      instructorId: params.instructorId,
      startDate: params.startDate,
      endDate: null,
      isActive: true,
      reason: params.reason ?? null,
      createdBy: ctx.actor.userId,
    };
    this.assignments.push(created);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'INSTRUCTOR_ASSIGNMENT_CHANGED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `asg-${created.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'instructor-service',
      payload: {
        schoolId: ctx.schoolId,
        studentId: params.studentId,
        instructorId: params.instructorId,
      },
    });

    return created;
  }

  async completeHandover(
    ctx: SchoolOperationContext,
    params: {
      studentId: string;
      previousInstructorId: string;
      newInstructorId: string;
      effectiveAt: string;
      reason: string;
      notes?: string | null;
      enrollmentId?: string | null;
    },
  ): Promise<InstructorHandoverDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_INSTRUCTOR_ASSIGNMENTS');

    await this.assignPrimaryInstructor(ctx, {
      studentId: params.studentId,
      instructorId: params.newInstructorId,
      startDate: params.effectiveAt,
      reason: params.reason,
    });

    const handover: InstructorHandoverDto = {
      id: `hnd_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      studentId: params.studentId,
      previousInstructorId: params.previousInstructorId,
      newInstructorId: params.newInstructorId,
      effectiveAt: params.effectiveAt,
      reason: params.reason,
      notes: params.notes ?? null,
      enrollmentId: params.enrollmentId ?? null,
      approvedBy: ctx.actor.userId,
      createdAt: new Date().toISOString(),
    };
    this.handovers.push(handover);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'INSTRUCTOR_HANDOVER_COMPLETED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `handover-${handover.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'instructor-service',
      payload: {
        schoolId: ctx.schoolId,
        studentId: params.studentId,
        previousInstructorId: params.previousInstructorId,
        newInstructorId: params.newInstructorId,
      },
    });

    return handover;
  }

  async addShift(
    ctx: SchoolOperationContext,
    input: {
      branchId: string;
      instructorId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      breakMinutes?: number;
      effectiveFrom: string;
      effectiveTo?: string | null;
    },
  ): Promise<InstructorShiftDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_INSTRUCTOR_SHIFTS');
    this.validateBranches(ctx.schoolId, [input.branchId]);

    const list = this.shifts.get(input.instructorId) ?? [];
    for (const s of list) {
      if (
        s.dayOfWeek === input.dayOfWeek &&
        !(input.endTime <= s.startTime || input.startTime >= s.endTime)
      ) {
        throw new InstructorError('Shift overlaps with an existing instructor shift');
      }
    }

    const shift: InstructorShiftDto = {
      id: `ish_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      instructorId: input.instructorId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      breakMinutes: input.breakMinutes ?? 0,
      effectiveFrom: input.effectiveFrom,
      effectiveTo: input.effectiveTo ?? null,
    };
    list.push(shift);
    this.shifts.set(input.instructorId, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'INSTRUCTOR_AVAILABILITY_CHANGED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: input.branchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `shift-${shift.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'instructor-service',
      payload: { schoolId: ctx.schoolId, instructorId: input.instructorId },
    });

    return shift;
  }

  /**
   * Urgent same-day sick call / mark-unavailable-today operational shortcut.
   * Immediately marks emergency APPROVED sick leave and emits CRITICAL INSTRUCTOR_UNAVAILABLE_URGENT.
   */
  async markUrgentSameDayUnavailable(
    ctx: SchoolOperationContext,
    params: {
      instructorId: string;
      date: string;
      startTime?: string | null;
      endTime?: string | null;
      reason: string;
    },
  ): Promise<InstructorLeaveRequestDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_INSTRUCTOR_LEAVE');

    const inst = this.instructors.get(params.instructorId);
    if (!inst || inst.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Instructor not found in school');
    }

    const leave: InstructorLeaveRequestDto = {
      id: `lv_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      instructorId: inst.id,
      date: params.date,
      startTime: params.startTime ?? null,
      endTime: params.endTime ?? null,
      isUrgentSickCall: true,
      reason: params.reason,
      status: LeaveRequestStatus.APPROVED,
      approvedBy: ctx.actor.userId,
      createdAt: new Date().toISOString(),
    };
    const list = this.leaves.get(inst.id) ?? [];
    list.push(leave);
    this.leaves.set(inst.id, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'INSTRUCTOR_UNAVAILABLE_URGENT',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `urgent-sick-${leave.id}`,
      priority: PriorityClass.CRITICAL,
      producer: 'instructor-service',
      payload: {
        schoolId: ctx.schoolId,
        instructorId: inst.id,
        date: params.date,
      },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'InstructorLeaveRequest',
      entityId: leave.id,
      afterMetadata: { isUrgentSickCall: true, date: params.date },
      reason: params.reason,
    });

    return leave;
  }

  /**
   * Authoritative availability contract consumed by Phase 9.
   */
  getAvailabilityForBooking(
    schoolId: string,
    instructorId: string,
    asOfDate: Date = new Date(),
  ): InstructorAvailabilityDto | null {
    const inst = this.instructors.get(instructorId);
    if (!inst || inst.schoolId !== schoolId) return null;

    const quals = this.qualifications.get(instructorId) ?? [];
    const mandatoryQuals = quals.filter((q) => q.isMandatory);
    const qualificationEligible =
      mandatoryQuals.length === 0 ||
      mandatoryQuals.every(
        (q) =>
          q.verificationStatus === QualificationVerificationStatus.VERIFIED &&
          new Date(q.expiryDate).getTime() > asOfDate.getTime(),
      );

    return {
      instructorId: inst.id,
      userId: inst.userId,
      schoolId: inst.schoolId,
      operationalStatus: inst.operationalStatus,
      eligibleBranchIds: inst.branchIds,
      gender: inst.gender,
      vehicleCategoriesTaught: inst.vehicleCategoriesTaught,
      transmissionsTaught: inst.transmissionsTaught,
      languagesSpoken: inst.languagesSpoken,
      qualificationEligible,
      activeShifts: this.shifts.get(instructorId) ?? [],
      approvedLeaves: (this.leaves.get(instructorId) ?? []).filter(
        (l) => l.status === LeaveRequestStatus.APPROVED,
      ),
    };
  }

  async getAssignedStudentIds(params: {
    schoolId: string;
    instructorUserId: string;
  }): Promise<readonly string[]> {
    const inst = [...this.instructors.values()].find(
      (i) => i.schoolId === params.schoolId && i.userId === params.instructorUserId,
    );
    if (!inst) return [];
    return this.assignments
      .filter((a) => a.schoolId === params.schoolId && a.instructorId === inst.id && a.isActive)
      .map((a) => a.studentId);
  }

  listInstructors(schoolId: string): InstructorProfileDto[] {
    return [...this.instructors.values()].filter((i) => i.schoolId === schoolId);
  }
}

export class InstructorSearchProvider implements ISearchProvider {
  public readonly type = 'INSTRUCTOR';
  public readonly requiredPermission = 'CAN_VIEW_INSTRUCTORS';

  constructor(private readonly instructorService: InstructorService) {}

  async search(params: {
    ctx: SchoolOperationContext;
    query: string;
    scope: ScopePredicate;
    page: number;
    pageSize: number;
  }): Promise<{ items: readonly SearchResultItem[]; total: number }> {
    const q = params.query.toLowerCase();
    const all = this.instructorService.listInstructors(params.scope.schoolId);
    const matches = all
      .filter(
        (i) =>
          (!params.scope.branchIds ||
            i.branchIds.some((b) => params.scope.branchIds!.includes(b))) &&
          (i.fullName.toLowerCase().includes(q) || i.employeeId.toLowerCase().includes(q)),
      )
      .map((i): SearchResultItem => ({
        type: 'INSTRUCTOR',
        id: i.id,
        title: i.fullName,
        subtitle: i.employeeId,
        maskedIdentifier: null,
        branchId: i.branchIds[0] ?? null,
      }));

    const start = (params.page - 1) * params.pageSize;
    return {
      items: matches.slice(start, start + params.pageSize),
      total: matches.length,
    };
  }
}
