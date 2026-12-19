export declare enum ProductType {
    COURSE_PACKAGE = "COURSE_PACKAGE",
    PAY_PER_LESSON = "PAY_PER_LESSON",
    REFRESHER = "REFRESHER",
    ADD_ON_SERVICE = "ADD_ON_SERVICE",
    LICENCE_SERVICE_ONLY = "LICENCE_SERVICE_ONLY"
}
export declare enum ProductStatus {
    DRAFT = "DRAFT",
    ACTIVE = "ACTIVE",
    ARCHIVED = "ARCHIVED"
}
export declare enum TransmissionType {
    MANUAL = "MANUAL",
    AUTOMATIC = "AUTOMATIC",
    ANY = "ANY",
    NOT_APPLICABLE = "NOT_APPLICABLE"
}
export declare enum FeeComponentType {
    TUITION = "TUITION",
    SIMULATOR = "SIMULATOR",
    THEORY = "THEORY",
    PICKUP = "PICKUP",
    LICENCE_ASSISTANCE = "LICENCE_ASSISTANCE",
    GOVT_RTO_FEE = "GOVT_RTO_FEE",
    TEST_DAY_VEHICLE = "TEST_DAY_VEHICLE",
    ADD_ON = "ADD_ON",
    OTHER = "OTHER"
}
export interface EntitlementTemplateDto {
    readonly practicalLessonCount: number;
    readonly practicalLessonDurationMinutes: number;
    readonly simulatorSessionCount: number;
    readonly simulatorDurationMinutes: number;
    readonly theoryClassCount: number;
    readonly includesTheoryAccess: boolean;
    readonly validityDays: number;
}
export interface CapabilityFlagsDto {
    readonly includesHomePickup: boolean;
    readonly includesLicenceAssistance: boolean;
    readonly includesRtoTestBooking: boolean;
    readonly includesTestDayVehicle: boolean;
}
export interface FeeComponentInput {
    readonly id?: string;
    readonly name: string;
    readonly description: string;
    readonly componentType: FeeComponentType;
    /** Decimal string (e.g. "450.00") to avoid floating-point drift */
    readonly amount: string;
    readonly currency: string;
    readonly taxClassificationCode: string;
    readonly isGovernmentFee: boolean;
    readonly dueBeforeTest: boolean;
    readonly isOptional: boolean;
    readonly isIncludedInBase: boolean;
}
export interface FeeComponentDto extends FeeComponentInput {
    readonly id: string;
}
export interface NextCoursePathwayDto {
    readonly id: string;
    readonly sourceProductId: string;
    readonly targetProductId: string;
    readonly displayOrder: number;
    readonly displayPitch: string | null;
    readonly discountNote: string | null;
}
export interface CourseProductDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchScope: 'ALL_BRANCHES' | 'SELECTED';
    readonly branchIds: readonly string[];
    readonly productType: ProductType;
    readonly name: string;
    readonly code: string;
    readonly description: string;
    readonly categoryId: string | null;
    readonly status: ProductStatus;
    readonly vehicleCategory: string;
    readonly transmissionType: TransmissionType;
    readonly requiresDualControl: boolean;
    readonly applicableLicenceCategoryCode: string | null;
    readonly requiresLicenceTrack: boolean;
    readonly entitlementTemplate: EntitlementTemplateDto;
    readonly capabilities: CapabilityFlagsDto;
    /** Decimal string or null (falls back to Phase 3 defaultExtraLessonFee) */
    readonly extraPracticalLessonRate: string | null;
    readonly nextCoursePathways: readonly NextCoursePathwayDto[];
    readonly createdAt: string;
    readonly updatedAt: string;
}
export interface AddonServiceDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchScope: 'ALL_BRANCHES' | 'SELECTED';
    readonly branchIds: readonly string[];
    readonly name: string;
    readonly code: string;
    readonly status: ProductStatus;
    readonly feeComponent: FeeComponentDto;
}
export interface PricingVersionDto {
    readonly id: string;
    readonly schoolId: string;
    readonly productId: string;
    readonly versionNumber: number;
    readonly effectiveFrom: string;
    readonly effectiveTo: string | null;
    readonly feeComponents: readonly FeeComponentDto[];
    readonly totalBaseAmount: string;
    readonly currency: string;
    readonly isReferenced: boolean;
    readonly createdBy: string;
    readonly createdAt: string;
}
export interface PricingSnapshotLineItemDto {
    readonly sourceKind: 'BASE_COMPONENT' | 'ADD_ON' | 'DISCOUNT';
    readonly sourceId: string;
    readonly name: string;
    readonly componentType: FeeComponentType;
    readonly amount: string;
    readonly currency: string;
    readonly taxClassificationCode: string;
    readonly isGovernmentFee: boolean;
    readonly dueBeforeTest: boolean;
}
export interface PricingSnapshotDto {
    readonly id: string;
    readonly schoolId: string;
    readonly branchId: string;
    readonly productId: string;
    readonly productType: ProductType;
    readonly pricingVersionId: string;
    readonly pricingVersionNumber: number;
    readonly lineItems: readonly PricingSnapshotLineItemDto[];
    readonly totalAmount: string;
    readonly governmentFeeTotal: string;
    readonly dueBeforeTestTotal: string;
    readonly currency: string;
    readonly entitlementTemplate: EntitlementTemplateDto;
    readonly capabilities: CapabilityFlagsDto;
    readonly extraPracticalLessonRate: string;
    readonly requiresLicenceTrack: boolean;
    readonly vehicleCategory: string;
    readonly requiresDualControl: boolean;
    readonly asOfDate: string;
    readonly createdAt: string;
}
//# sourceMappingURL=phase4-courses.d.ts.map