import { pool } from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { parseId, getJob, assertCanManage } from '../services/jobHelpers.js';

const STAGES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED'];

const pct = (part, whole) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

// Funnel = how many applications EVER reached each stage (from status history).
// Current status alone would hide people who moved on, so we use history.
function buildFunnel(reachedRows, rejected) {
  const reached = Object.fromEntries(STAGES.map((s) => [s, 0]));
  for (const r of reachedRows) reached[r.to_status] = Number(r.total);

  const funnel = STAGES.map((stage, i) => ({
    stage,
    count: reached[stage],
    // conversion from the previous stage
    conversionPct: i === 0 ? 100 : pct(reached[stage], reached[STAGES[i - 1]]),
  }));
  return { funnel, rejected: Number(rejected), total: reached.APPLIED };
}

// GET /api/analytics/overview  (all jobs of this recruiter, admin sees everything)
export const overview = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'ADMIN';
  const scope = isAdmin ? '' : 'WHERE j.recruiter_id = ?';
  const params = isAdmin ? [] : [req.user.id];

  const [reached] = await pool.query(
    `SELECT h.to_status, COUNT(DISTINCT h.application_id) AS total
     FROM application_status_history h
     JOIN applications a ON a.id = h.application_id
     JOIN jobs j ON j.id = a.job_id
     ${scope}
     ${isAdmin ? 'WHERE' : 'AND'} h.to_status IN ('APPLIED','SHORTLISTED','INTERVIEW','OFFERED')
     GROUP BY h.to_status`,
    params
  );

  const [[rej]] = await pool.query(
    `SELECT COUNT(*) AS total FROM applications a JOIN jobs j ON j.id = a.job_id
     ${scope}${isAdmin ? 'WHERE' : ' AND'} a.status = 'REJECTED'`,
    params
  );

  const [[avg]] = await pool.query(
    `SELECT ROUND(AVG(a.match_score), 2) AS avgScore FROM applications a
     JOIN jobs j ON j.id = a.job_id ${scope}`,
    params
  );

  const [perJob] = await pool.query(
    `SELECT j.id, j.title, j.status, COUNT(a.id) AS applicants,
            ROUND(AVG(a.match_score), 2) AS avgScore
     FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
     ${scope}
     GROUP BY j.id ORDER BY applicants DESC LIMIT 20`,
    params
  );

  res.json({
    success: true,
    ...buildFunnel(reached, rej.total),
    avgScore: Number(avg.avgScore || 0),
    jobs: perJob.map((j) => ({ ...j, applicants: Number(j.applicants), avgScore: Number(j.avgScore || 0) })),
  });
});

// GET /api/analytics/job/:jobId  (funnel, score buckets, top missing skills)
export const jobAnalytics = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.jobId, 'job id'));
  assertCanManage(job, req.user);

  const [reached] = await pool.query(
    `SELECT h.to_status, COUNT(DISTINCT h.application_id) AS total
     FROM application_status_history h
     JOIN applications a ON a.id = h.application_id
     WHERE a.job_id = ? AND h.to_status IN ('APPLIED','SHORTLISTED','INTERVIEW','OFFERED')
     GROUP BY h.to_status`,
    [job.id]
  );
  const [[rej]] = await pool.query(
    "SELECT COUNT(*) AS total FROM applications WHERE job_id = ? AND status = 'REJECTED'",
    [job.id]
  );

  const [buckets] = await pool.query(
    `SELECT CASE
              WHEN match_score >= 80 THEN '80-100'
              WHEN match_score >= 60 THEN '60-79'
              WHEN match_score >= 40 THEN '40-59'
              ELSE '0-39' END AS bucket,
            COUNT(*) AS total
     FROM applications WHERE job_id = ? GROUP BY bucket`,
    [job.id]
  );
  const order = ['0-39', '40-59', '60-79', '80-100'];
  const scoreBuckets = order.map((b) => ({
    bucket: b,
    count: Number(buckets.find((x) => x.bucket === b)?.total || 0),
  }));

  // Which required skills do applicants lack most often?
  const [apps] = await pool.query('SELECT missing_skills FROM applications WHERE job_id = ?', [job.id]);
  const counts = new Map();
  for (const a of apps) {
    const missing = typeof a.missing_skills === 'string' ? JSON.parse(a.missing_skills) : a.missing_skills;
    for (const s of missing?.required || []) counts.set(s, (counts.get(s) || 0) + 1);
  }
  const topMissingSkills = [...counts.entries()]
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  res.json({
    success: true,
    job: { id: job.id, title: job.title },
    ...buildFunnel(reached, rej.total),
    scoreBuckets,
    topMissingSkills,
  });
});