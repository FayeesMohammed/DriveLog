# Generic Multi-School Onboarding Checklist

1. **Tenant & Branches (Phase 1):** Platform admin creates `School` and initial HQ `Branch`, activates the first `SCHOOL_ADMIN`.
2. **Settings & Schedule (Phase 3):** Configure `schoolTimezone` (IANA), `operatingDays`, `operatingShifts`, `cancellationCutoffMinutes` (default `180`), `waitlistOfferWindowMinutes` (default `30`), `lessonReminderLeadHours` (`[24]`), `pinVerificationMode` + `pinVerificationStage`, `vehicleDocEnforcementMode`, and `paymentGateMode` (`NONE` | `WARN` | `BLOCK`).
3. **Post-Pass Configuration (Phase 3):** Set `postPassTrigger` (`DISABLED` | `ON_INTERNAL_ASSESSMENT_PASS` | `ON_OFFICIAL_LL_PASS` | `ON_OFFICIAL_DL_PASS`), `reviewRequestUrl` (HTTPS), and `offerNextCourseOnPass`.
4. **Licence Rules (Phase 3):** Publish `LicenceRuleVersion` for the school's jurisdiction (`llValidityDays`, `dlWaitAfterLlDays`, `dlTestWaitAfterFailDays`, `maxRetestAttempts`, `requiredDocuments`).
5. **Tax Profile (Phase 15):** Configure `TaxProfile` (`taxRegime`: `GST_IN` | `STANDARD_TAX` | `TAX_EXEMPT`, `gstin`, `pan`, `stateCode`, and separate `invoicePrefix` / `receiptPrefix` / `creditNotePrefix`).
6. **Courses, Fleet & Instructors (Phases 4, 7, 8):** Add courses/refresher products (`isGovernmentFee`, `dueBeforeTest`, `requiresLicenceTrack`, `nextCoursePathways`), vehicles (`hasDualControl`) & `SimulatorResource`s, and instructors + approved `InstructorPayoutAgreement` versions.
