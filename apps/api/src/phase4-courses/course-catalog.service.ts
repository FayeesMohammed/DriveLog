import crypto from 'node:crypto';
import {
  AddonServiceDto,
  AuditAction,
  CapabilityFlagsDto,
  CourseProductDto,
  EntitlementTemplateDto,
  FeeComponentDto,
  FeeComponentInput,
  FeeComponentType,
  IAuditLogService,
  IIdempotencyService,
  IOutboxService,
  NextCoursePathwayDto,
  PricingSnapshotDto,
  PricingSnapshotLineItemDto,
  PricingVersionDto,
  PriorityClass,
  ProductStatus,
  ProductType,
  SchoolOperationContext,
  TransmissionType,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';
import { formatMinorToDecimal, parseDecimalToMinor } from './decimal.js';

export class CourseCatalogError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CourseCatalogError';
  }
}

export class CourseCatalogService {
  private readonly products = new Map<string, CourseProductDto>();
  private readonly addons = new Map<string, AddonServiceDto>();
  private readonly pricingVersions = new Map<string, PricingVersionDto[]>();
  private readonly snapshots = new Map<string, PricingSnapshotDto>();

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
    private readonly settingsService: SchoolSettingsService,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private validateBranchIds(schoolId: string, branchIds: readonly string[]): void {
    for (const bid of branchIds) {
      const b = this.platformStore.branches.get(bid);
      if (!b || b.schoolId !== schoolId) {
        throw new TenantAuthorizationError(`Branch ${bid} does not belong to school ${schoolId}`);
      }
    }
  }

  async createProduct(
    ctx: SchoolOperationContext,
    input: {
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
    },
  ): Promise<CourseProductDto> {
    assertSchoolContext(ctx);
    const perm =
      input.productType === ProductType.COURSE_PACKAGE
        ? 'CAN_CREATE_COURSES'
        : 'CAN_MANAGE_STANDALONE_PRODUCTS';
    await this.authz.authorize(ctx, perm);

    const branchScope = input.branchScope ?? 'ALL_BRANCHES';
    const branchIds = input.branchIds ?? [];
    if (branchScope === 'SELECTED') {
      this.validateBranchIds(ctx.schoolId, branchIds);
    }

    const codeNorm = input.code.trim().toUpperCase();
    for (const p of this.products.values()) {
      if (p.schoolId === ctx.schoolId && p.code === codeNorm) {
        throw new CourseCatalogError(`Duplicate product code '${codeNorm}' in school`);
      }
    }

    if (input.extraPracticalLessonRate !== undefined && input.extraPracticalLessonRate !== null) {
      const minor = parseDecimalToMinor(input.extraPracticalLessonRate);
      if (minor < 0n) throw new CourseCatalogError('extraPracticalLessonRate cannot be negative');
    }

    const now = new Date().toISOString();
    const product: CourseProductDto = {
      id: `prd_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchScope,
      branchIds: [...branchIds],
      productType: input.productType,
      name: input.name,
      code: codeNorm,
      description: input.description,
      categoryId: input.categoryId ?? null,
      status: ProductStatus.DRAFT,
      vehicleCategory: input.vehicleCategory,
      transmissionType: input.transmissionType ?? TransmissionType.ANY,
      requiresDualControl: Boolean(input.requiresDualControl),
      applicableLicenceCategoryCode: input.applicableLicenceCategoryCode ?? null,
      requiresLicenceTrack:
        input.requiresLicenceTrack ??
        (input.productType === ProductType.COURSE_PACKAGE ||
          input.productType === ProductType.LICENCE_SERVICE_ONLY),
      entitlementTemplate: input.entitlementTemplate,
      capabilities: {
        includesHomePickup: Boolean(input.capabilities?.includesHomePickup),
        includesLicenceAssistance: Boolean(input.capabilities?.includesLicenceAssistance),
        includesRtoTestBooking: Boolean(input.capabilities?.includesRtoTestBooking),
        includesTestDayVehicle: Boolean(input.capabilities?.includesTestDayVehicle),
      },
      extraPracticalLessonRate: input.extraPracticalLessonRate ?? null,
      nextCoursePathways: [],
      createdAt: now,
      updatedAt: now,
    };

    this.products.set(product.id, product);
    return product;
  }

  async publishProduct(
    ctx: SchoolOperationContext,
    productId: string,
  ): Promise<CourseProductDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_PUBLISH_COURSES');

    const p = this.products.get(productId);
    if (!p || p.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Product not found in school');
    }
    const updated: CourseProductDto = {
      ...p,
      status: ProductStatus.ACTIVE,
      updatedAt: new Date().toISOString(),
    };
    this.products.set(productId, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'COURSE_PUBLISHED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      branchId: ctx.branchId ?? null,
      correlationId: ctx.correlationId,
      idempotencyKey: `course-pub-${productId}`,
      priority: PriorityClass.NORMAL,
      producer: 'course-catalog-service',
      payload: {
        schoolId: ctx.schoolId,
        productId,
        productType: updated.productType,
      },
    });

    await this.auditLog.record({
      ctx,
      action: AuditAction.CRITICAL_CONFIG_CHANGED,
      entityType: 'CourseProduct',
      entityId: productId,
      afterMetadata: { status: updated.status },
    });

    return updated;
  }

  async archiveProduct(
    ctx: SchoolOperationContext,
    productId: string,
  ): Promise<CourseProductDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_ARCHIVE_COURSES');

    const p = this.products.get(productId);
    if (!p || p.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Product not found in school');
    }
    const updated: CourseProductDto = {
      ...p,
      status: ProductStatus.ARCHIVED,
      updatedAt: new Date().toISOString(),
    };
    this.products.set(productId, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'PRODUCT_ARCHIVED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `product-arch-${productId}`,
      priority: PriorityClass.NORMAL,
      producer: 'course-catalog-service',
      payload: { schoolId: ctx.schoolId, productId },
    });

    return updated;
  }

  async configureNextCoursePathways(
    ctx: SchoolOperationContext,
    sourceProductId: string,
    targets: Array<{
      targetProductId: string;
      displayOrder: number;
      displayPitch?: string | null;
      discountNote?: string | null;
    }>,
  ): Promise<CourseProductDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_COURSE_PATHWAYS');

    const src = this.products.get(sourceProductId);
    if (!src || src.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Source product not found in school');
    }

    const pathways: NextCoursePathwayDto[] = targets.map((t) => {
      const target = this.products.get(t.targetProductId);
      if (!target || target.schoolId !== ctx.schoolId) {
        throw new TenantAuthorizationError('Target pathway product not found in school');
      }
      return {
        id: `pth_${crypto.randomUUID()}`,
        sourceProductId,
        targetProductId: t.targetProductId,
        displayOrder: t.displayOrder,
        displayPitch: t.displayPitch ?? null,
        discountNote: t.discountNote ?? null,
      };
    });

    const updated: CourseProductDto = {
      ...src,
      nextCoursePathways: pathways.sort((a, b) => a.displayOrder - b.displayOrder),
      updatedAt: new Date().toISOString(),
    };
    this.products.set(sourceProductId, updated);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'NEXT_COURSE_PATHWAY_UPDATED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `pathway-${sourceProductId}-${crypto.randomUUID()}`,
      priority: PriorityClass.NORMAL,
      producer: 'course-catalog-service',
      payload: {
        schoolId: ctx.schoolId,
        sourceProductId,
        targetProductIds: pathways.map((p) => p.targetProductId),
      },
    });

    return updated;
  }

  async createAddon(
    ctx: SchoolOperationContext,
    input: {
      name: string;
      code: string;
      branchScope?: 'ALL_BRANCHES' | 'SELECTED';
      branchIds?: readonly string[];
      feeComponent: FeeComponentInput;
    },
  ): Promise<AddonServiceDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_ADDONS');

    const branchScope = input.branchScope ?? 'ALL_BRANCHES';
    const branchIds = input.branchIds ?? [];
    if (branchScope === 'SELECTED') {
      this.validateBranchIds(ctx.schoolId, branchIds);
    }

    const minor = parseDecimalToMinor(input.feeComponent.amount);
    if (minor < 0n) throw new CourseCatalogError('Add-on amount cannot be negative');

    const addon: AddonServiceDto = {
      id: `add_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchScope,
      branchIds: [...branchIds],
      name: input.name,
      code: input.code.trim().toUpperCase(),
      status: ProductStatus.ACTIVE,
      feeComponent: {
        ...input.feeComponent,
        id: input.feeComponent.id ?? `fc_${crypto.randomUUID()}`,
        amount: formatMinorToDecimal(minor),
      },
    };
    this.addons.set(addon.id, addon);
    return addon;
  }

  async publishPricingVersion(
    ctx: SchoolOperationContext,
    params: {
      productId: string;
      effectiveFrom: string;
      effectiveTo?: string | null;
      currency: string;
      feeComponents: readonly FeeComponentInput[];
    },
  ): Promise<PricingVersionDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_COURSE_PRICING');

    const product = this.products.get(params.productId);
    if (!product || product.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Product not found in school');
    }

    let totalMinor = 0n;
    const normalizedComponents: FeeComponentDto[] = params.feeComponents.map((fc) => {
      const minor = parseDecimalToMinor(fc.amount);
      if (minor < 0n) {
        throw new CourseCatalogError(`Fee component '${fc.name}' cannot have negative amount`);
      }
      if (fc.isIncludedInBase) {
        totalMinor += minor;
      }
      return {
        ...fc,
        id: fc.id ?? `fc_${crypto.randomUUID()}`,
        amount: formatMinorToDecimal(minor),
      };
    });

    const list = this.pricingVersions.get(params.productId) ?? [];
    const nextVersionNumber = list.length + 1;

    const version: PricingVersionDto = {
      id: `pv_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      productId: params.productId,
      versionNumber: nextVersionNumber,
      effectiveFrom: params.effectiveFrom,
      effectiveTo: params.effectiveTo ?? null,
      feeComponents: normalizedComponents,
      totalBaseAmount: formatMinorToDecimal(totalMinor),
      currency: params.currency,
      isReferenced: false,
      createdBy: ctx.actor.userId,
      createdAt: new Date().toISOString(),
    };

    list.push(version);
    this.pricingVersions.set(params.productId, list);

    await this.outbox.enqueueInTransaction(null, {
      eventType: 'PRICING_VERSION_PUBLISHED',
      schemaVersion: 1,
      schoolId: ctx.schoolId,
      correlationId: ctx.correlationId,
      idempotencyKey: `pv-pub-${version.id}`,
      priority: PriorityClass.NORMAL,
      producer: 'course-catalog-service',
      payload: {
        schoolId: ctx.schoolId,
        productId: params.productId,
        pricingVersionId: version.id,
        versionNumber: version.versionNumber,
      },
    });

    return version;
  }

  getActivePricingVersion(schoolId: string, productId: string): PricingVersionDto | null {
    const list = (this.pricingVersions.get(productId) ?? []).filter(
      (v) => v.schoolId === schoolId,
    );
    return list.length > 0 ? list[list.length - 1] : null;
  }

  async listCatalogForBranch(
    ctx: SchoolOperationContext,
    branchId: string,
  ): Promise<readonly CourseProductDto[]> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_VIEW_COURSES');
    this.validateBranchIds(ctx.schoolId, [branchId]);

    return [...this.products.values()].filter(
      (p) =>
        p.schoolId === ctx.schoolId &&
        p.status === ProductStatus.ACTIVE &&
        (p.branchScope === 'ALL_BRANCHES' || p.branchIds.includes(branchId)),
    );
  }

  /**
   * Canonical idempotent PricingSnapshot creation for Phase 5 & Phase 14.
   * Preserves all line-item flags (isGovernmentFee, dueBeforeTest, taxClassificationCode)
   * and freezes entitlement/capability/rate metadata.
   */
  async createPricingSnapshot(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      productId: string;
      branchId: string;
      selectedAddonIds?: readonly string[];
      discountAmount?: string | null;
      discountLabel?: string | null;
      asOfDate?: string;
    },
  ): Promise<PricingSnapshotDto> {
    assertSchoolContext(ctx);
    this.validateBranchIds(ctx.schoolId, [params.branchId]);

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase4.createPricingSnapshot',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        const product = this.products.get(params.productId);
        if (!product || product.schoolId !== ctx.schoolId) {
          throw new TenantAuthorizationError('Product not found in school');
        }
        if (product.status !== ProductStatus.ACTIVE) {
          throw new CourseCatalogError('Cannot snapshot an inactive/draft product');
        }
        if (
          product.branchScope === 'SELECTED' &&
          !product.branchIds.includes(params.branchId)
        ) {
          throw new CourseCatalogError('Product is not available at the selected branch');
        }

        const pvList = this.pricingVersions.get(product.id) ?? [];
        if (pvList.length === 0) {
          throw new CourseCatalogError('Product has no published pricing version');
        }
        const activePv = pvList[pvList.length - 1];
        // Mark pricing version as referenced so it is never mutated
        pvList[pvList.length - 1] = { ...activePv, isReferenced: true };

        const lineItems: PricingSnapshotLineItemDto[] = [];
        let totalMinor = 0n;
        let govtMinor = 0n;
        let dueBeforeTestMinor = 0n;

        for (const fc of activePv.feeComponents) {
          if (!fc.isIncludedInBase) continue;
          const minor = parseDecimalToMinor(fc.amount);
          totalMinor += minor;
          if (fc.isGovernmentFee) govtMinor += minor;
          if (fc.dueBeforeTest) dueBeforeTestMinor += minor;

          lineItems.push({
            sourceKind: 'BASE_COMPONENT',
            sourceId: fc.id,
            name: fc.name,
            componentType: fc.componentType,
            amount: fc.amount,
            currency: fc.currency,
            taxClassificationCode: fc.taxClassificationCode,
            isGovernmentFee: fc.isGovernmentFee,
            dueBeforeTest: fc.dueBeforeTest,
          });
        }

        for (const addonId of params.selectedAddonIds ?? []) {
          const addon = this.addons.get(addonId);
          if (!addon || addon.schoolId !== ctx.schoolId || addon.status !== ProductStatus.ACTIVE) {
            throw new CourseCatalogError(`Add-on ${addonId} not found or inactive`);
          }
          if (addon.branchScope === 'SELECTED' && !addon.branchIds.includes(params.branchId)) {
            throw new CourseCatalogError(`Add-on ${addon.name} not available at branch`);
          }
          const minor = parseDecimalToMinor(addon.feeComponent.amount);
          totalMinor += minor;
          if (addon.feeComponent.isGovernmentFee) govtMinor += minor;
          if (addon.feeComponent.dueBeforeTest) dueBeforeTestMinor += minor;

          lineItems.push({
            sourceKind: 'ADD_ON',
            sourceId: addon.id,
            name: addon.name,
            componentType: addon.feeComponent.componentType,
            amount: addon.feeComponent.amount,
            currency: addon.feeComponent.currency,
            taxClassificationCode: addon.feeComponent.taxClassificationCode,
            isGovernmentFee: addon.feeComponent.isGovernmentFee,
            dueBeforeTest: addon.feeComponent.dueBeforeTest,
          });
        }

        if (params.discountAmount) {
          const discMinor = parseDecimalToMinor(params.discountAmount);
          if (discMinor < 0n) {
            throw new CourseCatalogError('Discount amount must be positive');
          }
          totalMinor = totalMinor > discMinor ? totalMinor - discMinor : 0n;
          lineItems.push({
            sourceKind: 'DISCOUNT',
            sourceId: 'discount',
            name: params.discountLabel ?? 'Applied Discount',
            componentType: FeeComponentType.OTHER,
            amount: formatMinorToDecimal(-discMinor),
            currency: activePv.currency,
            taxClassificationCode: 'DISCOUNT',
            isGovernmentFee: false,
            dueBeforeTest: false,
          });
        }

        const fallbackExtraRate = this.settingsService.resolveSetting<number>(
          ctx.schoolId,
          'defaultExtraLessonFee',
          params.branchId,
        ).value;
        const extraRateStr =
          product.extraPracticalLessonRate ??
          formatMinorToDecimal(BigInt(Math.round((fallbackExtraRate ?? 0) * 100)));

        const snapshot: PricingSnapshotDto = {
          id: `ps_${crypto.randomUUID()}`,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          productId: product.id,
          productType: product.productType,
          pricingVersionId: activePv.id,
          pricingVersionNumber: activePv.versionNumber,
          lineItems,
          totalAmount: formatMinorToDecimal(totalMinor),
          governmentFeeTotal: formatMinorToDecimal(govtMinor),
          dueBeforeTestTotal: formatMinorToDecimal(dueBeforeTestMinor),
          currency: activePv.currency,
          entitlementTemplate: { ...product.entitlementTemplate },
          capabilities: { ...product.capabilities },
          extraPracticalLessonRate: extraRateStr,
          requiresLicenceTrack: product.requiresLicenceTrack,
          vehicleCategory: product.vehicleCategory,
          requiresDualControl: product.requiresDualControl,
          asOfDate: params.asOfDate ?? new Date().toISOString(),
          createdAt: new Date().toISOString(),
        };

        this.snapshots.set(snapshot.id, snapshot);
        return snapshot;
      },
    });

    return res.response;
  }

  getSnapshot(schoolId: string, snapshotId: string): PricingSnapshotDto | null {
    const snap = this.snapshots.get(snapshotId);
    if (!snap || snap.schoolId !== schoolId) return null;
    return snap;
  }

  getProductById(schoolId: string, productId: string): CourseProductDto | null {
    const prod = this.products.get(productId);
    if (!prod || prod.schoolId !== schoolId) return null;
    return prod;
  }
}
