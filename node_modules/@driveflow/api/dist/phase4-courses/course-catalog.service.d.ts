import { AddonServiceDto, CapabilityFlagsDto, CourseProductDto, EntitlementTemplateDto, FeeComponentInput, IAuditLogService, IIdempotencyService, IOutboxService, PricingSnapshotDto, PricingVersionDto, ProductType, SchoolOperationContext, TransmissionType } from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
export declare class CourseCatalogError extends Error {
    constructor(message: string);
}
export declare class CourseCatalogService {
    private readonly platformStore;
    private readonly authz;
    private readonly settingsService;
    private readonly idempotency;
    private readonly auditLog;
    private readonly outbox;
    private readonly products;
    private readonly addons;
    private readonly pricingVersions;
    private readonly snapshots;
    constructor(platformStore: PlatformStore, authz: AuthorizationService, settingsService: SchoolSettingsService, idempotency: IIdempotencyService, auditLog: IAuditLogService, outbox: IOutboxService);
    private validateBranchIds;
    createProduct(ctx: SchoolOperationContext, input: {
        productType: ProductType;
        name: string;
        code: string;
        description: string;
        categoryId?: string | null;
        branchScope?: 'ALL_BRANCHES' | 'SELECTED';
        branchIds?: readonly string[];
        vehicleCategory: string;
        transmissionType?: TransmissionType;
        requiresDualControl?: boolean;
        applicableLicenceCategoryCode?: string | null;
        requiresLicenceTrack?: boolean;
        entitlementTemplate: EntitlementTemplateDto;
        capabilities?: Partial<CapabilityFlagsDto>;
        extraPracticalLessonRate?: string | null;
    }): Promise<CourseProductDto>;
    publishProduct(ctx: SchoolOperationContext, productId: string): Promise<CourseProductDto>;
    archiveProduct(ctx: SchoolOperationContext, productId: string): Promise<CourseProductDto>;
    configureNextCoursePathways(ctx: SchoolOperationContext, sourceProductId: string, targets: Array<{
        targetProductId: string;
        displayOrder: number;
        displayPitch?: string | null;
        discountNote?: string | null;
    }>): Promise<CourseProductDto>;
    createAddon(ctx: SchoolOperationContext, input: {
        name: string;
        code: string;
        branchScope?: 'ALL_BRANCHES' | 'SELECTED';
        branchIds?: readonly string[];
        feeComponent: FeeComponentInput;
    }): Promise<AddonServiceDto>;
    publishPricingVersion(ctx: SchoolOperationContext, params: {
        productId: string;
        effectiveFrom: string;
        effectiveTo?: string | null;
        currency: string;
        feeComponents: readonly FeeComponentInput[];
    }): Promise<PricingVersionDto>;
    getActivePricingVersion(schoolId: string, productId: string): PricingVersionDto | null;
    listCatalogForBranch(ctx: SchoolOperationContext, branchId: string): Promise<readonly CourseProductDto[]>;
    /**
     * Canonical idempotent PricingSnapshot creation for Phase 5 & Phase 14.
     * Preserves all line-item flags (isGovernmentFee, dueBeforeTest, taxClassificationCode)
     * and freezes entitlement/capability/rate metadata.
     */
    createPricingSnapshot(ctx: SchoolOperationContext, params: {
        idempotencyKey: string;
        productId: string;
        branchId: string;
        selectedAddonIds?: readonly string[];
        discountAmount?: string | null;
        discountLabel?: string | null;
        asOfDate?: string;
    }): Promise<PricingSnapshotDto>;
    getSnapshot(schoolId: string, snapshotId: string): PricingSnapshotDto | null;
    getProductById(schoolId: string, productId: string): CourseProductDto | null;
}
//# sourceMappingURL=course-catalog.service.d.ts.map