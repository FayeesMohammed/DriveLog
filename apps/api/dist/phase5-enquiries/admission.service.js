import crypto from 'node:crypto';
import { AdmissionStatus, AuditAction, EnquiryStatus, ExistingLicenceStatus, InstructorGenderPreference, PriorityClass, ProductType, SignatureAcceptanceStatus, SignatureSignerRole, } from '@driveflow/contracts';
import { normalizePhoneE164 } from '../otp/otp.service.js';
import { assertSchoolContext, TenantAuthorizationError, } from '../tenant/tenant-context.service.js';
export class AdmissionError extends Error {
    constructor(message) {
        super(message);
        this.name = 'AdmissionError';
    }
}
export class AdmissionService {
    authz;
    enquiryService;
    catalogService;
    fileStorage;
    studentPort;
    invoicePort;
    idempotency;
    auditLog;
    outbox;
    applications = new Map();
    enrollments = new Map();
    purchases = new Map();
    constructor(authz, enquiryService, catalogService, fileStorage, studentPort, invoicePort, idempotency, auditLog, outbox) {
        this.authz = authz;
        this.enquiryService = enquiryService;
        this.catalogService = catalogService;
        this.fileStorage = fileStorage;
        this.studentPort = studentPort;
        this.invoicePort = invoicePort;
        this.idempotency = idempotency;
        this.auditLog = auditLog;
        this.outbox = outbox;
    }
    /**
     * Zero re-entry conversion from an Enquiry into an AdmissionApplication.
     */
    async createFromEnquiry(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_MANAGE_ADMISSIONS');
        const enq = this.enquiryService.getEnquiry(ctx.schoolId, params.enquiryId);
        if (!enq) {
            throw new TenantAuthorizationError('Enquiry not found in school');
        }
        const now = new Date().toISOString();
        const app = {
            id: `adm_${crypto.randomUUID()}`,
            schoolId: ctx.schoolId,
            branchId: enq.preferredBranchId,
            sourceEnquiryId: enq.id,
            targetProductId: params.targetProductId,
            targetProductType: params.targetProductType,
            fullName: enq.fullName,
            phoneE164: enq.phoneE164,
            email: enq.email,
            dateOfBirth: enq.dateOfBirth,
            homeAddress: enq.homeAddress,
            preferredPickupLocation: enq.preferredPickupLocation,
            preferredInstructorGender: enq.preferredInstructorGender,
            preferredTimeWindow: enq.preferredTimeWindow,
            existingLicenceStatus: enq.existingLicenceStatus,
            existingLicenceNumber: enq.existingLicenceNumber,
            existingLicenceExpiryDate: enq.existingLicenceExpiryDate,
            requiredDocumentTypes: params.requiredDocumentTypes ?? [],
            verifiedDocumentRefs: {},
            requiresGuardianSignature: Boolean(params.requiresGuardianSignature),
            signatures: [],
            status: AdmissionStatus.DRAFT,
            studentId: null,
            pricingSnapshotId: null,
            enrollmentId: null,
            purchaseId: null,
            createdAt: now,
            updatedAt: now,
        };
        this.applications.set(app.id, app);
        await this.enquiryService.transitionStatus(ctx, enq.id, EnquiryStatus.ADMISSION_IN_PROGRESS);
        return app;
    }
    async attachVerifiedDocument(ctx, admissionId, documentType, phase6DocumentRef) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_VERIFY_DOCUMENTS');
        const app = this.applications.get(admissionId);
        if (!app || app.schoolId !== ctx.schoolId) {
            throw new TenantAuthorizationError('Admission application not found');
        }
        const updated = {
            ...app,
            verifiedDocumentRefs: {
                ...app.verifiedDocumentRefs,
                [documentType]: phase6DocumentRef,
            },
            updatedAt: new Date().toISOString(),
        };
        this.applications.set(admissionId, updated);
        return updated;
    }
    /**
     * Idempotent mobile touch signature capture stored in Phase 1 private file storage.
     */
    async captureSignature(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_CAPTURE_SIGNATURES');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase5.captureSignature',
            key: params.idempotencyKey,
            payload: {
                admissionApplicationId: params.admissionApplicationId,
                termsVersion: params.termsVersion,
                signerRole: params.signerRole,
            },
            handler: async () => {
                const app = this.applications.get(params.admissionApplicationId);
                if (!app || app.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('Admission application not found');
                }
                const storedFile = await this.fileStorage.uploadPrivateFile(ctx, {
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    originalFilename: `signature-${app.id}-${params.signerRole}.png`,
                    declaredContentType: 'image/png',
                    content: params.signaturePngBytes,
                    uploadedByUserId: ctx.actor.userId,
                });
                const sig = {
                    signatureId: `sig_${crypto.randomUUID()}`,
                    admissionApplicationId: app.id,
                    termsVersion: params.termsVersion,
                    signerName: params.signerName,
                    signerRole: params.signerRole,
                    signedAt: new Date().toISOString(),
                    signatureMethod: params.signatureMethod,
                    fileRef: storedFile.fileId,
                    acceptanceStatus: SignatureAcceptanceStatus.SIGNED,
                };
                const updated = {
                    ...app,
                    signatures: [...app.signatures, sig],
                    updatedAt: new Date().toISOString(),
                };
                this.applications.set(app.id, updated);
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'ADMISSION_SIGNED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `adm-signed-${sig.signatureId}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'admission-service',
                    payload: {
                        schoolId: ctx.schoolId,
                        admissionApplicationId: app.id,
                        signatureId: sig.signatureId,
                    },
                });
                return sig;
            },
        });
        return res.response;
    }
    /**
     * Completes admission -> creates/links Phase 6 student -> creates Phase 4 PricingSnapshot ->
     * creates Enrollment (course/package) -> requests Phase 15 invoice.
     * Gated by required documents and required signatures; idempotent on retries.
     */
    async approveAndEnroll(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_APPROVE_ADMISSIONS');
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase5.approveAndEnroll',
            key: params.idempotencyKey,
            payload: params,
            handler: async () => {
                const app = this.applications.get(params.admissionApplicationId);
                if (!app || app.schoolId !== ctx.schoolId) {
                    throw new TenantAuthorizationError('Admission application not found');
                }
                if (app.targetProductType !== ProductType.COURSE_PACKAGE &&
                    app.targetProductType !== ProductType.LICENCE_SERVICE_ONLY) {
                    throw new AdmissionError('Standalone products (REFRESHER / PAY_PER_LESSON) must use createStandalonePurchase instead of Enrollment');
                }
                // Gate 1: Required documents
                for (const reqDoc of app.requiredDocumentTypes) {
                    if (!app.verifiedDocumentRefs[reqDoc]) {
                        throw new AdmissionError(`Cannot approve admission: required document '${reqDoc}' is pending verification`);
                    }
                }
                // Gate 2: Required signatures
                const hasStudentOrRepSig = app.signatures.some((s) => s.acceptanceStatus === SignatureAcceptanceStatus.SIGNED &&
                    (s.signerRole === SignatureSignerRole.STUDENT ||
                        s.signerRole === SignatureSignerRole.AUTHORIZED_REPRESENTATIVE));
                if (!hasStudentOrRepSig) {
                    throw new AdmissionError('Cannot approve admission: student/representative signature is required');
                }
                if (app.requiresGuardianSignature) {
                    const hasGuardianSig = app.signatures.some((s) => s.acceptanceStatus === SignatureAcceptanceStatus.SIGNED &&
                        s.signerRole === SignatureSignerRole.GUARDIAN);
                    if (!hasGuardianSig) {
                        throw new AdmissionError('Cannot approve admission: guardian signature is required');
                    }
                }
                // 1. Create/link Phase 6 student profile (zero re-entry)
                const { studentId } = await this.studentPort.findOrCreateStudentFromAdmission(ctx, {
                    schoolId: ctx.schoolId,
                    preferredBranchId: app.branchId,
                    fullName: app.fullName,
                    phoneE164: app.phoneE164,
                    email: app.email,
                    dateOfBirth: app.dateOfBirth,
                    homeAddress: app.homeAddress,
                    preferredPickupLocation: app.preferredPickupLocation,
                    preferredInstructorGender: app.preferredInstructorGender,
                    preferredTimeWindow: app.preferredTimeWindow,
                    existingLicenceStatus: app.existingLicenceStatus,
                    existingLicenceNumber: app.existingLicenceNumber,
                    existingLicenceExpiryDate: app.existingLicenceExpiryDate,
                });
                // 2. Create immutable Phase 4 PricingSnapshot
                const snapshot = await this.catalogService.createPricingSnapshot(ctx, {
                    idempotencyKey: `adm-snap-${app.id}`,
                    productId: app.targetProductId,
                    branchId: app.branchId,
                    selectedAddonIds: params.selectedAddonIds,
                    discountAmount: params.discountAmount,
                });
                const enrollmentId = `enr_${crypto.randomUUID()}`;
                const { invoiceId } = await this.invoicePort.requestInvoiceForSnapshot(ctx, {
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    studentId,
                    referenceType: 'ENROLLMENT',
                    referenceId: enrollmentId,
                    snapshot,
                });
                const enrollment = {
                    id: enrollmentId,
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    studentId,
                    admissionApplicationId: app.id,
                    productId: app.targetProductId,
                    pricingSnapshotId: snapshot.id,
                    invoiceId,
                    createdAt: new Date().toISOString(),
                };
                this.enrollments.set(enrollmentId, enrollment);
                const updatedApp = {
                    ...app,
                    status: AdmissionStatus.ENROLLED,
                    studentId,
                    pricingSnapshotId: snapshot.id,
                    enrollmentId,
                    updatedAt: new Date().toISOString(),
                };
                this.applications.set(app.id, updatedApp);
                if (app.sourceEnquiryId) {
                    await this.enquiryService.transitionStatus(ctx, app.sourceEnquiryId, EnquiryStatus.CONVERTED, `Enrolled ${enrollmentId}`);
                }
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'ADMISSION_APPROVED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `adm-app-${app.id}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'admission-service',
                    payload: { schoolId: ctx.schoolId, admissionApplicationId: app.id },
                });
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'STUDENT_ENROLLED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: app.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `stu-enr-${enrollmentId}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'admission-service',
                    payload: { schoolId: ctx.schoolId, enrollmentId, studentId },
                });
                await this.auditLog.record({
                    ctx,
                    action: AuditAction.PLATFORM_ACTION,
                    entityType: 'Enrollment',
                    entityId: enrollmentId,
                    afterMetadata: { studentId, pricingSnapshotId: snapshot.id },
                });
                return { application: updatedApp, enrollment };
            },
        });
        return res.response;
    }
    /**
     * Standalone purchase flow for PAY_PER_LESSON / REFRESHER / ADD_ON_SERVICE.
     * Never forces an Enrollment record.
     */
    async createStandalonePurchase(ctx, params) {
        assertSchoolContext(ctx);
        await this.authz.authorize(ctx, 'CAN_CREATE_PURCHASES');
        if (params.productType === ProductType.COURSE_PACKAGE) {
            throw new AdmissionError('Course packages must go through Enrollment, not standalone purchase');
        }
        const res = await this.idempotency.executeIdempotent({
            schoolId: ctx.schoolId,
            operation: 'phase5.standalonePurchase',
            key: params.idempotencyKey,
            payload: params,
            handler: async () => {
                const phoneE164 = normalizePhoneE164(params.phone);
                const { studentId } = await this.studentPort.findOrCreateStudentFromAdmission(ctx, {
                    schoolId: ctx.schoolId,
                    preferredBranchId: params.branchId,
                    fullName: params.fullName,
                    phoneE164,
                    email: params.email ?? null,
                    dateOfBirth: null,
                    homeAddress: null,
                    preferredPickupLocation: params.preferredPickupLocation ?? null,
                    preferredInstructorGender: params.preferredInstructorGender ?? InstructorGenderPreference.ANY,
                    preferredTimeWindow: null,
                    existingLicenceStatus: params.existingLicenceStatus ?? ExistingLicenceStatus.HAS_DL,
                    existingLicenceNumber: null,
                    existingLicenceExpiryDate: null,
                });
                const snapshot = await this.catalogService.createPricingSnapshot(ctx, {
                    idempotencyKey: `pur-snap-${params.idempotencyKey}`,
                    productId: params.productId,
                    branchId: params.branchId,
                    selectedAddonIds: params.selectedAddonIds,
                });
                const purchaseId = `pur_${crypto.randomUUID()}`;
                const { invoiceId } = await this.invoicePort.requestInvoiceForSnapshot(ctx, {
                    schoolId: ctx.schoolId,
                    branchId: params.branchId,
                    studentId,
                    referenceType: 'PURCHASE',
                    referenceId: purchaseId,
                    snapshot,
                });
                const purchase = {
                    id: purchaseId,
                    schoolId: ctx.schoolId,
                    branchId: params.branchId,
                    studentId,
                    productId: params.productId,
                    productType: params.productType,
                    pricingSnapshotId: snapshot.id,
                    invoiceId,
                    createdAt: new Date().toISOString(),
                };
                this.purchases.set(purchaseId, purchase);
                await this.outbox.enqueueInTransaction(null, {
                    eventType: 'STANDALONE_PURCHASE_CREATED',
                    schemaVersion: 1,
                    schoolId: ctx.schoolId,
                    branchId: params.branchId,
                    correlationId: ctx.correlationId,
                    idempotencyKey: `pur-evt-${purchaseId}`,
                    priority: PriorityClass.NORMAL,
                    producer: 'admission-service',
                    payload: { schoolId: ctx.schoolId, purchaseId, studentId },
                });
                return purchase;
            },
        });
        return res.response;
    }
}
//# sourceMappingURL=admission.service.js.map