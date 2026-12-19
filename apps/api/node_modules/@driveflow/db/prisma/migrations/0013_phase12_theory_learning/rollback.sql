-- Corrective rollback for Phase 12 RLS policies
DROP POLICY IF EXISTS "tenant_isolation_theory_cat" ON "TheoryCategory";
DROP POLICY IF EXISTS "tenant_isolation_theory_topic" ON "TheoryTopic";
DROP POLICY IF EXISTS "tenant_isolation_theory_mod" ON "TheoryModule";
DROP POLICY IF EXISTS "tenant_isolation_theory_lesson" ON "TheoryLesson";
DROP POLICY IF EXISTS "tenant_isolation_theory_ver" ON "TheoryContentVersion";
DROP POLICY IF EXISTS "tenant_isolation_theory_q" ON "TheoryQuestion";
DROP POLICY IF EXISTS "tenant_isolation_theory_qv" ON "TheoryQuestionVersion";
DROP POLICY IF EXISTS "tenant_isolation_mock_test" ON "MockTest";
DROP POLICY IF EXISTS "tenant_isolation_mock_cfg" ON "MockTestConfigurationVersion";
DROP POLICY IF EXISTS "tenant_isolation_mock_attempt" ON "MockTestAttempt";
DROP POLICY IF EXISTS "tenant_isolation_mock_attempt_q" ON "MockTestAttemptQuestion";
DROP POLICY IF EXISTS "tenant_isolation_theory_prog" ON "TheoryLearningProgress";
DROP POLICY IF EXISTS "tenant_isolation_theory_topic_prog" ON "TheoryTopicProgress";
