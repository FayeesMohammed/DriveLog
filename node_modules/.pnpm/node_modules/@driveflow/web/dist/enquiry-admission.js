export function createInitialSignaturePadState(termsVersion, viewportWidthPx = 380) {
    return {
        viewportWidthPx,
        strokes: [],
        termsVersion,
        acceptedTerms: false,
    };
}
export function isSignatureReadyToSubmit(state) {
    return state.acceptedTerms && state.strokes.length > 0;
}
export const PHASE5_UI_PAGES = [
    { id: 'PUBLIC_ENQUIRY_FORM', label: 'Public Enquiry Intake' },
    { id: 'ENQUIRY_PIPELINE', label: 'Enquiries & Duplicate Warnings' },
    { id: 'FOLLOW_UPS_AND_TRIALS', label: 'Follow-ups & Trial Requests' },
    { id: 'ADMISSION_CHECKLIST_AND_SIGNATURE', label: 'Admission & Mobile Signature' },
    { id: 'STANDALONE_CHECKOUT', label: 'Standalone Refresher / Pay-Per-Lesson Checkout' },
];
//# sourceMappingURL=enquiry-admission.js.map