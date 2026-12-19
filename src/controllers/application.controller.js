import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { canonicalSkill } from '../utils/skillsList.js';
import { canTransition, TRANSITIONS } from '../services/statusMachine.js';
import { toCsv } from '../services/csvExport.js';
import {
  parseId, getJob, getJobSkills, assertCanManage, getStudentWithSkills, scoreFor,
} from '../services/jobHelpers.js';

// ---------- Student ----------

export const applyToJob = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.id, 'job id'));
  if (job.status !== 'OPEN') throw new AppError('This job is closed', 400);

  const student = await getStudentWithSkills(req.user.id);
  if (!student) throw new AppError('Create your profile first', 400);

  const m = scoreFor(student, job, await getJobSkills(job.id));
  if (!m.eligible) throw new AppError('You do not meet the eligibility rules', 403, m.reasons);

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      `INSERT INTO applications (job_id, student_id, match_score, matched_skills, missing_skills)
       VALUES (?, ?, ?, ?, ?)`,
      [
        job.id,
        student.id,
        m.score,
        JSON.stringify(m.matchedSkills),
        JSON.stringify({ required: m.missingRequired, optional: m.missingOptional }),
      ]
    );
    await conn.query(
      `INSERT INTO application_status_history (application_id, from_status, to_status, changed_by)
       VALUES (?, NULL, 'APPLIED', ?)`,
      [result.insertId, req.user.id]
    );
    await conn.commit();
    res.status(201).json({
      success: true,
      applicationId: result.insertId,
      matchScore: m.score,
      breakdown: m.breakdown,
      missingRequired: m.missingRequired,
      missingOptional: m.missingOptional,
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') throw new AppError('You already applied to this job', 409);
    throw err;
  } finally {
    conn.release();
  }
});

export const myApplications = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.id, a.status, a.match_score, a.matched_skills, a.missing_skills, a.applied_at,
            j.id AS job_id, j.title, j.company
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN student_profiles sp ON sp.id = a.student_id
     WHERE sp.user_id = ?
     ORDER BY a.applied_at DESC`,
    [req.user.id]
  );
  res.json({ success: true, applications: rows.map((r) => ({ ...r, match_score: Number(r.match_score) })) });
});

// ---------- Recruiter ----------

const ORDER = {
  score: 'a.match_score DESC, a.id ASC',
  cgpa: 'sp.cgpa DESC, a.id ASC',
  recent: 'a.applied_at DESC, a.id DESC',
};

// Server-side filtering: all conditions run inside MySQL
async function fetchCandidates(jobId, f) {
  const where = ['a.job_id = ?'];
  const params = [jobId];

  if (f.minCgpa !== undefined) { where.push('sp.cgpa >= ?'); params.push(f.minCgpa); }
  if (f.branch) { where.push('sp.branch = ?'); params.push(f.branch); }
  if (f.minScore !== undefined) { where.push('a.match_score >= ?'); params.push(f.minScore); }
  if (f.status) { where.push('a.status = ?'); params.push(f.status); }

  // The candidate must have ALL requested skills
  const wanted = f.skills
    ? [...new Set(f.skills.split(',').map((s) => s.trim()).filter(Boolean).map((s) => canonicalSkill(s) || s))]
    : [];
  if (wanted.length) {
    where.push(
      `(SELECT COUNT(DISTINCT s2.id) FROM student_skills ss2
        JOIN skills s2 ON s2.id = ss2.skill_id
        WHERE ss2.student_id = sp.id AND s2.name IN (?)) = ?`
    );
    params.push(wanted, wanted.length);
  }

  const [rows] = await pool.query(
    `SELECT a.id, a.status, a.match_score, a.matched_skills, a.missing_skills, a.applied_at,
            u.name, u.email, sp.cgpa, sp.branch, sp.graduation_year, sp.experience_years,
            (SELECT GROUP_CONCAT(s.name ORDER BY s.name SEPARATOR ', ')
               FROM student_skills ss JOIN skills s ON s.id = ss.skill_id
              WHERE ss.student_id = sp.id) AS skills
     FROM applications a
     JOIN student_profiles sp ON sp.id = a.student_id
     JOIN users u ON u.id = sp.user_id
     WHERE ${where.join(' AND ')}
     ORDER BY ${ORDER[f.sort] || ORDER.score}`,
    params
  );

  return rows.map((r) => ({
    ...r,
    cgpa: Number(r.cgpa),
    match_score: Number(r.match_score),
    experience_years: Number(r.experience_years),
  }));
}

export const getCandidates = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.jobId, 'job id'));
  assertCanManage(job, req.user);
  const candidates = await fetchCandidates(job.id, req.query);
  res.json({ success: true, count: candidates.length, candidates });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const job = await getJob(parseId(req.params.jobId, 'job id'));
  assertCanManage(job, req.user);

  // Default export = shortlisted candidates
  const rows = await fetchCandidates(job.id, { ...req.query, status: req.query.status || 'SHORTLISTED' });
  const data = rows.map((r) => ({
    ...r,
    missing: (r.missing_skills?.required || []).join('; '),
    applied: new Date(r.applied_at).toISOString().slice(0, 10),
  }));

  const csv = toCsv(
    [
      { key: 'name', label: 'Name' },
      { key: 'email', label: 'Email' },
      { key: 'branch', label: 'Branch' },
      { key: 'cgpa', label: 'CGPA' },
      { key: 'graduation_year', label: 'Graduation Year' },
      { key: 'experience_years', label: 'Experience (years)' },
      { key: 'match_score', label: 'Match Score' },
      { key: 'status', label: 'Status' },
      { key: 'skills', label: 'Skills' },
      { key: 'missing', label: 'Missing Required Skills' },
      { key: 'applied', label: 'Applied On' },
    ],
    data
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="job-${job.id}-candidates.csv"`);
  res.send('\uFEFF' + csv); // BOM so Excel reads UTF-8 correctly
});

async function moveStatus(conn, application, to, userId) {
  await conn.query('UPDATE applications SET status = ? WHERE id = ?', [to, application.id]);
  await conn.query(
    `INSERT INTO application_status_history (application_id, from_status, to_status, changed_by)
     VALUES (?, ?, ?, ?)`,
    [application.id, application.status, to, userId]
  );
}

export const updateStatus = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id, 'application id');
  const { status } = req.body;

  const [rows] = await pool.query(
    `SELECT a.id, a.status, j.recruiter_id FROM applications a
     JOIN jobs j ON j.id = a.job_id WHERE a.id = ?`,
    [id]
  );
  const app = rows[0];
  if (!app) throw new AppError('Application not found', 404);
  if (req.user.role !== 'ADMIN' && app.recruiter_id !== req.user.id) {
    throw new AppError('You can only manage your own jobs', 403);
  }
  if (!canTransition(app.status, status)) {
    throw new AppError(`Cannot move from ${app.status} to ${status}`, 400, {
      allowedNext: TRANSITIONS[app.status],
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await moveStatus(conn, app, status, req.user.id);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  res.json({ success: true, id, from: app.status, to: status });
});

// Valid changes are applied, invalid ones are skipped and reported
export const bulkUpdateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const ids = [...new Set(req.body.applicationIds)];

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT a.id, a.status, j.recruiter_id FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.id IN (?) FOR UPDATE OF a`,
      [ids]
    );
    const found = new Map(rows.map((r) => [r.id, r]));

    const updated = [];
    const skipped = [];
    for (const id of ids) {
      const app = found.get(id);
      if (!app || (req.user.role !== 'ADMIN' && app.recruiter_id !== req.user.id)) {
        skipped.push({ id, reason: 'Not found or not allowed' });
      } else if (!canTransition(app.status, status)) {
        skipped.push({ id, reason: `${app.status} -> ${status} is not allowed` });
      } else {
        await moveStatus(conn, app, status, req.user.id);
        updated.push(id);
      }
    }
    await conn.commit();
    res.json({ success: true, updatedCount: updated.length, updated, skipped });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});