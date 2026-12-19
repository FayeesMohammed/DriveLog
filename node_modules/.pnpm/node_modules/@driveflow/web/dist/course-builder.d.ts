import { ProductType } from '@driveflow/contracts';
export type CourseBuilderSectionId = 'COURSES_AND_PACKAGES' | 'STANDALONE_AND_REFRESHER' | 'ADDONS' | 'FEE_COMPONENTS' | 'NEXT_COURSE_PATHWAYS' | 'PRICING_HISTORY';
export interface CourseBuilderSectionDescriptor {
    readonly id: CourseBuilderSectionId;
    readonly label: string;
}
export declare const COURSE_BUILDER_SECTIONS: readonly CourseBuilderSectionDescriptor[];
export declare function requiresEnrollmentRelationship(productType: ProductType): boolean;
//# sourceMappingURL=course-builder.d.ts.map