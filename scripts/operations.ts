import { getStore } from "../src/lib/store";
const store = getStore();
const reports = {
  learners: "SELECT count(*)::int learners FROM users",
  firstExercise:
    "SELECT count(DISTINCT user_id)::int verified_learners FROM attempts WHERE passed AND NOT assisted",
  sevenDayReturn:
    "SELECT count(DISTINCT a.user_id)::int returned_after_seven_days FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.created_at>=u.created_at+interval '7 days'",
  checkpoint:
    "SELECT exercise_id,count(*)::int attempts,count(*) FILTER(WHERE passed AND NOT assisted)::int independent_passes FROM attempts WHERE exercise_id LIKE '%-11' GROUP BY exercise_id",
  delayedRecall:
    "SELECT count(*)::int delayed_independent_passes FROM attempts a WHERE a.passed AND NOT a.assisted AND EXISTS(SELECT 1 FROM attempts b WHERE b.user_id=a.user_id AND b.exercise_id=a.exercise_id AND b.passed AND NOT b.assisted AND b.created_at<a.created_at-interval '1 day')",
  publishedProjects:
    "SELECT count(*)::int published_projects FROM project_portfolios",
  builderIterations:
    "SELECT count(DISTINCT user_id)::int participating_learners,count(*)::int saved_iterations FROM builder_challenge_entries WHERE created_at>now()-interval '28 days'",
  postProjectReturn:
    "SELECT count(DISTINCT e.user_id)::int returned_to_builder_lab_after_seven_days FROM builder_challenge_entries e JOIN project_portfolios p ON p.user_id=e.user_id WHERE e.created_at>=p.published_at+interval '7 days'",
  queue:
    "SELECT status,count(*)::int jobs,avg(extract(epoch FROM claimed_at-created_at))::float average_wait_seconds FROM jobs GROUP BY status",
  grading:
    "SELECT avg((result->>'durationMs')::float)::float average_execution_ms FROM jobs WHERE result ? 'durationMs'",
  moderation: "SELECT count(*)::int unresolved_reports FROM reports",
  quotas:
    "SELECT kind,count(*)::int requests FROM service_events WHERE created_at>now()-interval '7 days' GROUP BY kind",
};
for (const [metric, sql] of Object.entries(reports))
  console.log(metric, JSON.stringify((await store.pool.query(sql)).rows));
console.log(
  "Infrastructure and model costs must be reconciled with provider billing; request counts are not monetary costs.",
);
await store.pool.end();
