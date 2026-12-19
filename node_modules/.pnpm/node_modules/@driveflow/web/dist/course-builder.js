import { ProductType } from '@driveflow/contracts';
export const COURSE_BUILDER_SECTIONS = [
    { id: 'COURSES_AND_PACKAGES', label: 'Courses & Packages' },
    { id: 'STANDALONE_AND_REFRESHER', label: 'Standalone & Refresher Products' },
    { id: 'ADDONS', label: 'Reusable Add-ons' },
    { id: 'FEE_COMPONENTS', label: 'Fee Components (Govt Fee & Due-Before-Test)' },
    { id: 'NEXT_COURSE_PATHWAYS', label: 'Next-Course Pathways' },
    { id: 'PRICING_HISTORY', label: 'Pricing Version History' },
];
export function requiresEnrollmentRelationship(productType) {
    return (productType === ProductType.COURSE_PACKAGE ||
        productType === ProductType.LICENCE_SERVICE_ONLY);
}
//# sourceMappingURL=course-builder.js.map