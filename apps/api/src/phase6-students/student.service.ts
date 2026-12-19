import crypto from 'node:crypto';
import {
  AuditAction,
  DocumentVerificationStatus,
  ExistingLicenceStatus,
  GuardianLinkFlag,
  GuardianProfileDto,
  GuardianStudentLinkDto,
  IAuditLogService,
  IFileStorageService,
  IGuardianLinkLookupPort,
  IOutboxService,
  ISearchProvider,
  IStudentProfilePort,
  InstructorGenderPreference,
  PriorityClass,
  SchoolOperationContext,
  ScopeKind,
  ScopePredicate,
  SearchResultItem,
  StudentDocumentDto,
  StudentProfileDto,
  StudentStatus,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { normalizePhoneE164 } from '../otp/otp.service.js';
import { maskPhone } from '../search/search.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';

export class StudentProfileService
  implements IStudentProfilePort, IGuardianLinkLookupPort
{
  private readonly students = new Map<string, StudentProfileDto>();
  private readonly guardians = new Map<string, GuardianProfileDto>();
  private readonly links = new Map<string, GuardianStudentLinkDto>();
  private readonly documents = new Map<string, StudentDocumentDto>();
  private regSeq = 1000;

  constructor(
    private readonly authz: AuthorizationService,
    private readonly fileStorage: IFileStorageService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private findSharedPhoneIds(schoolId: string, phoneE164: string | null): string[] {
    if (!phoneE164) return [];
    const ids: string[] = [];
    for (const s of this.students.values()) {
      if (s.schoolId === schoolId && s.phoneE164 === phoneE164) {
        ids.push(s.id);
      }
    }
    return ids;
  }

  async createStudent(
    ctx: SchoolOperationContext,
    input: {
      preferredBranchId: string;
      fullName: string;
      phone?: string | null;
      email?: string | null;
      dateOfBirth?: string | null;
      homeAddress?: string | null;
      preferredPickupLocation?: string | null;
      preferredInstructorGender?: InstructorGenderPreference;
      preferredTimeWindow?: string | null;
      existingLicenceStatus?: ExistingLicenceStatus;
      existingLicenceNumber?: string | null;
      existingLicenceExpiryDate?: string | null;
    },
  ): Promise<StudentProfileDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_CREATE_STUDENTS');
    return this.createStudentInternal(ctx, input);
  }

  async findOrCreateStudentFromAdmission(
    ctx: SchoolOperationContext,
    input: {
      schoolId: string;
      preferredBranchId: string;
      fullName: string;
      phoneE164: string;
      email: string | null;
      dateOfBirth: string | null;
      homeAddress: string | null;
      preferredPickupLocation: string | null;
      preferredInstructorGender: InstructorGenderPreference;
      preferredTimeWindow: string | null;
      existingLicenceStatus: ExistingLicenceStatus;
      existingLicenceNumber: string | null;
      existingLicenceExpiryDate: string | null;
    },
  ): Promise<{ studentId: string }> {
    assertSchoolContext(ctx);
    for (const s of this.students.values()) {
      if (
        s.schoolId === ctx.schoolId &&
        s.phoneE164 === input.phoneE164 &&
        s.fullName.toLowerCase() === input.fullName.toLowerCase()
      ) {
        return { studentId: s.id };
      }
    }
    const created = await this.createStudentInternal(ctx, {
      ...input,
      phone: input.phoneE164,
    });
    return { studentId: created.id };
  }

  private async createStudentInternal(
    ctx: SchoolOperationContext,
    input: {
      preferredBranchId: string;
      fullName: string;
      phone?: string | null;
      email?: string | null;
      dateOfBirth?: string | null;
      homeAddress?: string | null;
      preferredPickupLocation?: string | null;
      preferredInstructorGender?: InstructorGenderPreference;
      preferredTimeWindow?: string | null;
      existingLicenceStatus?: ExistingLicenceStatus;
      existingLicenceNumber?: string | null;
      existingLicenceExpiryDate?: string | null;
    },
  ): Promise<StudentProfileDto> {
    const phoneE164 = input.phone ? normalizePhoneE164(input.phone) : null;
    const sharedIds = this.findSharedPhoneIds(ctx.schoolId, phoneE164);
    const now = new Date().toISOString();
    const id = `stu_${crypto.randomUUID()}`;
    this.regSeq += 1;

    const student: StudentProfileDto = {
      id,
      schoolId: ctx.schoolId,
      preferredBranchId: input.preferredBranchId,
      registrationNumber: `REG-${this.regSeq}`,
      fullName: input.fullName.trim(),
      phoneE164,
      email: input.email ? input.email.trim().toLowerCase() : null,
      dateOfBirth: input.dateOfBirth ?? null,
      homeAddress: input.homeAddress ?? null,
      preferredPickupLocation: input.preferredPickupLocation ?? null,
      preferredInstructorGender:
        input.preferredInstructorGender ?? InstructorGenderPreference.ANY,
      preferredTimeWindow: input.preferredTimeWindow ?? null,
      existingLicenceStatus: input.existingLicenceStatus ?? ExistingLicenceStatus.NONE,
      existingLicenceNumber: input.existingLicenceNumber ?? null,
      existingLicenceExpiryDate: input.existingLicenceExpiryDate ?? null,
      emergencyContacts: [],
      notes: null,
      sharedPhoneWarningStudentIds: sharedIds,
      status: StudentStatus.ACTIVE,
      createdAt: now,
      updatedAt: now,
    };

    this.students.set(id, student);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'student.created',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: input.preferredBranchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `stu-created-${id}`,
      priority: PriorityClass.NORMAL,
      producer: 'student-service',
      payload: { studentId: id, schoolId: ctx.schoolId },
    });

    return student;
  }

  async linkGuardian(
    ctx: SchoolOperationContext,
    params: {
      studentId: string;
      guardianUserId?: string | null;
      fullName: string;
      phone: string;
      email?: string | null;
      relationshipLabel: string;
      flags?: readonly GuardianLinkFlag[];
      recordMinorConsent?: boolean;
    },
  ): Promise<{ guardian: GuardianProfileDto; link: GuardianStudentLinkDto }> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_GUARDIAN_RELATIONSHIPS');

    const stu = this.students.get(params.studentId);
    if (!stu || stu.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Student not found in school');
    }

    const now = new Date().toISOString();
    const guardian: GuardianProfileDto = {
      id: `grd_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      fullName: params.fullName,
      phoneE164: normalizePhoneE164(params.phone),
      email: params.email ?? null,
      relationshipLabel: params.relationshipLabel,
      createdAt: now,
    };
    this.guardians.set(guardian.id, guardian);

    const link: GuardianStudentLinkDto = {
      id: `gsl_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      guardianId: guardian.id,
      guardianUserId: params.guardianUserId ?? null,
      studentId: stu.id,
      enabled: true,
      flags: params.flags ?? [
        GuardianLinkFlag.VIEW_TRAINING,
        GuardianLinkFlag.VIEW_FINANCIALS,
      ],
      consentRecordedAt: params.recordMinorConsent ? now : null,
      consentRecordedBy: params.recordMinorConsent ? ctx.actor.userId : null,
      createdAt: now,
    };
    this.links.set(link.id, link);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'guardian.linked',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: stu.preferredBranchId,
      correlationId: ctx.correlationId,
      idempotencyKey: `grd-link-${link.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'student-service',
      payload: { studentId: stu.id, guardianId: guardian.id },
    });

    return { guardian, link };
  }

  async getLinkedStudents(params: {
    schoolId: string;
    guardianUserId: string;
    requiredFlag?: GuardianLinkFlag;
  }): Promise<readonly { studentId: string; enabled: boolean; flags: readonly GuardianLinkFlag[] }[]> {
    const out: Array<{ studentId: string; enabled: boolean; flags: readonly GuardianLinkFlag[] }> = [];
    for (const l of this.links.values()) {
      if (
        l.schoolId === params.schoolId &&
        l.guardianUserId === params.guardianUserId &&
        l.enabled &&
        (!params.requiredFlag || l.flags.includes(params.requiredFlag))
      ) {
        out.push({ studentId: l.studentId, enabled: l.enabled, flags: l.flags });
      }
    }
    return out;
  }

  async uploadStudentDocument(
    ctx: SchoolOperationContext,
    params: {
      studentId: string;
      documentType: string;
      originalFilename: string;
      declaredContentType: string;
      content: Uint8Array;
    },
  ): Promise<StudentDocumentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_UPLOAD_STUDENT_DOCUMENTS');

    const stu = this.students.get(params.studentId);
    if (!stu || stu.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Student not found in school');
    }

    const stored = await this.fileStorage.uploadPrivateFile(ctx, {
      schoolId: ctx.schoolId,
      branchId: stu.preferredBranchId,
      originalFilename: params.originalFilename,
      declaredContentType: params.declaredContentType,
      content: params.content,
      uploadedByUserId: ctx.actor.userId,
    });

    const doc: StudentDocumentDto = {
      id: `sdoc_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: stu.preferredBranchId,
      studentId: stu.id,
      documentType: params.documentType,
      fileId: stored.fileId,
      verificationStatus: DocumentVerificationStatus.PENDING,
      verifiedBy: null,
      verifiedAt: null,
      rejectionReason: null,
      createdAt: new Date().toISOString(),
    };
    this.documents.set(doc.id, doc);
    return doc;
  }

  async verifyDocument(
    ctx: SchoolOperationContext,
    documentId: string,
    decision: 'VERIFIED' | 'REJECTED',
    rejectionReason?: string | null,
  ): Promise<StudentDocumentDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VERIFY_DOCUMENTS');

    const doc = this.documents.get(documentId);
    if (!doc || doc.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Document not found in school');
    }
    const updated: StudentDocumentDto = {
      ...doc,
      verificationStatus:
        decision === 'VERIFIED'
          ? DocumentVerificationStatus.VERIFIED
          : DocumentVerificationStatus.REJECTED,
      verifiedBy: ctx.actor.userId,
      verifiedAt: new Date().toISOString(),
      rejectionReason: decision === 'REJECTED' ? (rejectionReason ?? 'Rejected') : null,
    };
    this.documents.set(documentId, updated);

    await this.auditLog.record({
      ctx,
      action: AuditAction.PLATFORM_ACTION,
      entityType: 'StudentDocument',
      entityId: documentId,
      afterMetadata: { verificationStatus: updated.verificationStatus },
    });
    return updated;
  }

  getStudent(schoolId: string, studentId: string): StudentProfileDto | null {
    const s = this.students.get(studentId);
    if (!s || s.schoolId !== schoolId) return null;
    return s;
  }

  listScopedStudents(scope: ScopePredicate): StudentProfileDto[] {
    const out: StudentProfileDto[] = [];
    for (const s of this.students.values()) {
      if (s.schoolId !== scope.schoolId) continue;
      if (scope.branchIds && !scope.branchIds.includes(s.preferredBranchId)) continue;
      if (scope.scopeKind === ScopeKind.ASSIGNED && !scope.assignedStudentIds?.includes(s.id)) continue;
      if (scope.scopeKind === ScopeKind.LINKED && !scope.linkedStudentIds?.includes(s.id)) continue;
      if (scope.scopeKind === ScopeKind.OWN && scope.ownProfileId !== s.id) continue;
      out.push(s);
    }
    return out;
  }
}

export class StudentSearchProvider implements ISearchProvider {
  public readonly type = 'STUDENT';
  public readonly requiredPermission = 'CAN_VIEW_STUDENTS';

  constructor(private readonly studentService: StudentProfileService) {}

  async search(params: {
    ctx: SchoolOperationContext;
    query: string;
    scope: ScopePredicate;
    page: number;
    pageSize: number;
  }): Promise<{ items: readonly SearchResultItem[]; total: number }> {
    const q = params.query.toLowerCase();
    const scoped = this.studentService.listScopedStudents(params.scope);
    const matches = scoped
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.registrationNumber.toLowerCase().includes(q) ||
          (s.phoneE164 && s.phoneE164.includes(q)) ||
          (s.email && s.email.toLowerCase().includes(q)),
      )
      .map((s): SearchResultItem => ({
        type: 'STUDENT',
        id: s.id,
        title: s.fullName,
        subtitle: s.registrationNumber,
        maskedIdentifier: maskPhone(s.phoneE164),
        branchId: s.preferredBranchId,
      }));

    const start = (params.page - 1) * params.pageSize;
    return {
      items: matches.slice(start, start + params.pageSize),
      total: matches.length,
    };
  }
}
