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

export function createInitialSignaturePadState(
  termsVersion: string,
  viewportWidthPx: number = 380,
): MobileTouchSignaturePadState {
  return {
    viewportWidthPx,
    strokes: [],
    termsVersion,
    acceptedTerms: false,
  };
}

export function isSignatureReadyToSubmit(state: MobileTouchSignaturePadState): boolean {
  return state.acceptedTerms && state.strokes.length > 0;
}

export type EnquiryAdmissionPageId =
  | 'PUBLIC_ENQUIRY_FORM'
  | 'ENQUIRY_PIPELINE'
  | 'FOLLOW_UPS_AND_TRIALS'
  | 'ADMISSION_CHECKLIST_AND_SIGNATURE'
  | 'STANDALONE_CHECKOUT';

export const PHASE5_UI_PAGES: readonly { id: EnquiryAdmissionPageId; label: string }[] = [
  { id: 'PUBLIC_ENQUIRY_FORM', label: 'Public Enquiry Intake' },
  { id: 'ENQUIRY_PIPELINE', label: 'Enquiries & Duplicate Warnings' },
  { id: 'FOLLOW_UPS_AND_TRIALS', label: 'Follow-ups & Trial Requests' },
  { id: 'ADMISSION_CHECKLIST_AND_SIGNATURE', label: 'Admission & Mobile Signature' },
  { id: 'STANDALONE_CHECKOUT', label: 'Standalone Refresher / Pay-Per-Lesson Checkout' },
];
