import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { computeMatch } from './matchScore.js';

export function parseId(value, label = 'id') {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0) throw new AppError(`Invalid ${label}`, 400);
  return n;
}

export async function getJob(jobId) {
  const [rows] = await pool.query('SELECT * FROM jobs WHERE id = ?', [jobId]);
  if (!rows[0]) throw new AppError('Job not found', 404);
  return rows[0];
}

export async function getJobSkills(jobId) {
  const [rows] = await pool.query(
    `SELECT s.name, js.is_required FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id = ? ORDER BY js.is_required DESC, s.name`,
    [jobId]
  );
  return rows.map((r) => ({ name: r.name, isRequired: Boolean(r.is_required) }));
}

// One query for many jobs: Map(jobId -> [{ name, isRequired }])
export async function getSkillsForJobs(jobIds) {
  const map = new Map();
  if (jobIds.length === 0) return map;
  const [rows] = await pool.query(
    `SELECT js.job_id, s.name, js.is_required FROM job_skills js
     JOIN skills s ON s.id = js.skill_id
     WHERE js.job_id IN (?) ORDER BY js.is_required DESC, s.name`,
    [jobIds]
  );
  for (const r of rows) {
    if (!map.has(r.job_id)) map.set(r.job_id, []);
    map.get(r.job_id).push({ name: r.name, isRequired: Boolean(r.is_required) });
  }
  return map;
}

// Recruiters manage only their own jobs. Admins manage all.
export function assertCanManage(job, user) {
  if (user.role !== 'ADMIN' && job.recruiter_id !== user.id) {
    throw new AppError('You can only manage your own jobs', 403);
  }
}

export async function getStudentWithSkills(userId) {
  const [rows] = await pool.query(
    'SELECT id, cgpa, experience_years FROM student_profiles WHERE user_id = ?',
    [userId]
  );
  if (!rows[0]) return null;
  const [skillRows] = await pool.query(
    `SELECT s.name FROM student_skills ss
     JOIN skills s ON s.id = ss.skill_id WHERE ss.student_id = ?`,
    [rows[0].id]
  );
  return {
    id: rows[0].id,
    cgpa: Number(rows[0].cgpa),
    experience: Number(rows[0].experience_years),
    skills: skillRows.map((r) => r.name),
  };
}

export function scoreFor(student, job, jobSkills) {
  return computeMatch({
    studentSkills: student.skills,
    jobSkills,
    studentExperience: student.experience,
    minExperience: Number(job.min_experience),
    studentCgpa: student.cgpa,
    minCgpa: Number(job.min_cgpa),
  });
}