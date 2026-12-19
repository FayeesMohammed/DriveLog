-- Phase 12 Theory Learning, Question Bank, Mock Tests & Theory Readiness Migration
-- Registered in docs/architecture/database-ownership.md (F-31).

ALTER TABLE "TheoryCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryTopic" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryModule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryLesson" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryContentVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryQuestion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryQuestionVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MockTest" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MockTestConfigurationVersion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MockTestAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MockTestAttemptQuestion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryLearningProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "TheoryTopicProgress" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_theory_cat" ON "TheoryCategory"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_topic" ON "TheoryTopic"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_mod" ON "TheoryModule"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_lesson" ON "TheoryLesson"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_ver" ON "TheoryContentVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_q" ON "TheoryQuestion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_qv" ON "TheoryQuestionVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_mock_test" ON "MockTest"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_mock_cfg" ON "MockTestConfigurationVersion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_mock_attempt" ON "MockTestAttempt"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_mock_attempt_q" ON "MockTestAttemptQuestion"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_prog" ON "TheoryLearningProgress"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
CREATE POLICY "tenant_isolation_theory_topic_prog" ON "TheoryTopicProgress"
  USING (current_setting('app.bypass_rls', true) = 'true' OR "schoolId" = current_setting('app.current_school_id', true));
