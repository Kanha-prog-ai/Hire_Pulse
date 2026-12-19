import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { canonicalSkill } from '../utils/skillsList.js';
import {
  parseId, getJob, getJobSkills, getSkillsForJobs,
  assertCanManage, getStudentWithSkills, scoreFor,
} from '../services/jobHelpers.js';

export const createJob = asyncHandler(async (req, res) => {
  const { title, company, description, location, jobType, minCgpa, minExperience, skills } = req.body;

  // Normalize names ("reactjs" -> "React") and remove duplicates
  const unique = new Map();
  for (const s of skills) unique.set(canonicalSkill(s.name) || s.name, s.isRequired);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO jobs (recruiter_id, title, company, description, location, job_type, min_cgpa, min_experience)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, company, description, location, jobType, minCgpa, minExperience]
    );
    const jobId = result.insertId;

    for (const [name, isRequired] of unique) {
      await conn.query('INSERT IGNORE INTO skills (name) VALUES (?)', [name]);
      await conn.query(
        'INSERT INTO job_skills (job_id, skill_id, is_required) SELECT ?, id, ? FROM skills WHERE name = ?',
        [jobId, isRequired ? 1 : 0, name]
      );
    }
    await conn.commit();

    res.status(201).json({
      success: true,
      job: { id: jobId, title, company, location, jobType, minCgpa, minExperience },
      skills: await getJobSkills(jobId),
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// Open jobs. Students also get their match score and gap report for each job.
export const listJobs = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const where = ["j.status = 'OPEN'"];
  const params = [];
  if (q) {
    where.push('MATCH(j.title, j.description) AGAINST (? IN NATURAL LANGUAGE MODE)');
    params.push(q);
  }

  const [jobs] = await pool.query(
    `SELECT j.id, j.title, j.company, j.description, j.location, j.job_type,
            j.min_cgpa, j.min_experience, j.created_at
     FROM jobs j WHERE ${where.join(' AND ')}
     ORDER BY j.created_at DESC LIMIT 100`,
    params
  );
  const skillMap = await getSkillsForJobs(jobs.map((j) => j.id));

  let student = null;
  let applied = new Set();
  if (req.user.role === 'STUDENT') {
    student = await getStudentWithSkills(req.user.id);
    if (student) {
      const [apps] = await pool.query('SELECT job_id FROM applications WHERE student_id = ?', [student.id]);
      applied = new Set(apps.map((a) => a.job_id));
    }
  }

  const result = jobs.map((job) => {
    const skills = skillMap.get(job.id) || [];
    const base = {
      ...job,
      min_cgpa: Number(job.min_cgpa),
      min_experience: Number(job.min_experience),
      skills,
    };
    if (!student) return base;
    const m = scoreFor(student, job, skills);
    return {
      ...base,
      applied: applied.has(job.id),
      match: {
        score: m.score,
        missingRequired: m.missingRequired,
        missingOptional: m.missingOptional,
        eligible: m.eligible,
        reasons: m.reasons,
      },
    };
  });

  res.json({ success: true, count: result.length, jobs: result });
});

// Full transparent score and gap report for one job (student only)
export const getJobMatch = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.id, 'job id'));
  const student = await getStudentWithSkills(req.user.id);
  if (!student) throw new AppError('Create your profile first', 400);
  const result = scoreFor(student, job, await getJobSkills(job.id));
  res.json({ success: true, jobId: job.id, title: job.title, ...result });
});

export const myJobs = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT j.id, j.title, j.company, j.status, j.created_at, COUNT(a.id) AS applicants
     FROM jobs j LEFT JOIN applications a ON a.job_id = j.id
     WHERE j.recruiter_id = ?
     GROUP BY j.id ORDER BY j.created_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, jobs: rows });
});

export const closeJob = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.id, 'job id'));
  assertCanManage(job, req.user);
  await pool.query("UPDATE jobs SET status = 'CLOSED' WHERE id = ?", [job.id]);
  res.json({ success: true, message: 'Job closed' });
});