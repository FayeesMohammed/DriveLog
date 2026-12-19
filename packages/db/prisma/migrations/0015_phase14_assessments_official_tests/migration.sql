-- Phase 14: Internal Assessments, Official LL/DL Tests, Extra Lessons & Post-Pass RLS

ALTER TABLE "InternalDrivingAssessment" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "InternalDrivingAssessment" FORCE ROW LEVEL SECURITY;
CREATE POLICY "internal_driving_assessment_school_isolation"
  ON "InternalDrivingAssessment"
  USING ("schoolId" = app.current_school_id())
  WITH CHECK ("schoolId" = app.current_school_id());

ALTER TABLE "OfficialLicenceTest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "OfficialLicenceTest" FORCE ROW LEVEL SECURITY;
CREATE POLICY "official_licence_test_school_isolation"
  ON "OfficialLicenceTest"
  USING ("schoolId" = app.current_school_id())
  WITH CHECK ("schoolId" = app.current_school_id());

ALTER TABLE "ExtraLessonRecommendation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ExtraLessonRecommendation" FORCE ROW LEVEL SECURITY;
CREATE POLICY "extra_lesson_recommendation_school_isolation"
  ON "ExtraLessonRecommendation"
  USING ("schoolId" = app.current_school_id())
  WITH CHECK ("schoolId" = app.current_school_id());

ALTER TABLE "PostPassWorkflowLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PostPassWorkflowLog" FORCE ROW LEVEL SECURITY;
CREATE POLICY "post_pass_workflow_log_school_isolation"
  ON "PostPassWorkflowLog"
  USING ("schoolId" = app.current_school_id())
  WITH CHECK ("schoolId" = app.current_school_id());
