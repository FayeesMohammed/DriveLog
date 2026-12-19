-- Rollback Phase 14 RLS policies

DROP POLICY IF EXISTS "post_pass_workflow_log_school_isolation" ON "PostPassWorkflowLog";
DROP POLICY IF EXISTS "extra_lesson_recommendation_school_isolation" ON "ExtraLessonRecommendation";
DROP POLICY IF EXISTS "official_licence_test_school_isolation" ON "OfficialLicenceTest";
DROP POLICY IF EXISTS "internal_driving_assessment_school_isolation" ON "InternalDrivingAssessment";
