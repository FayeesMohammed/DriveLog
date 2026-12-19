export interface TouchSignatureStrokePoint {
    readonly x: number;
    readonly y: number;
}
export interface MobileTouchSignaturePadState {
    readonly viewportWidthPx: number;
    readonly strokes: readonly (readonly TouchSignatureStrokePoint[])[];
    readonly termsVersion: string;
    readonly acceptedTerms: boolean;
}
export declare function createInitialSignaturePadState(termsVersion: string, viewportWidthPx?: number): MobileTouchSignaturePadState;
export declare function isSignatureReadyToSubmit(state: MobileTouchSignaturePadState): boolean;
export type EnquiryAdmissionPageId = 'PUBLIC_ENQUIRY_FORM' | 'ENQUIRY_PIPELINE' | 'FOLLOW_UPS_AND_TRIALS' | 'ADMISSION_CHECKLIST_AND_SIGNATURE' | 'STANDALONE_CHECKOUT';
export declare const PHASE5_UI_PAGES: readonly {
    id: EnquiryAdmissionPageId;
    label: string;
}[];
//# sourceMappingURL=enquiry-admission.d.ts.map