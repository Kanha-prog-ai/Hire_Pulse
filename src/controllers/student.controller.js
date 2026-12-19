import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { extractPdfText, analyzeResume } from '../services/resumeParser.js';
import { addStudentSkills, replaceStudentSkills, getStudentSkills } from '../services/skillStore.js';

async function findProfile(userId) {
  const [rows] = await pool.query('SELECT * FROM student_profiles WHERE user_id = ?', [userId]);
  return rows[0] || null;
}

export const getProfile = asyncHandler(async (req, res) => {
  const profile = await findProfile(req.user.id);
  if (!profile) throw new AppError('Profile not created yet', 404);
  const { resume_text, ...safe } = profile; // do not send the full resume text
  res.json({ success: true, profile: { ...safe, skills: await getStudentSkills(profile.id) } });
});

export const saveProfile = asyncHandler(async (req, res) => {
  const { cgpa, branch, graduationYear, skills } = req.body;

  await pool.query(
    `INSERT INTO student_profiles (user_id, cgpa, branch, graduation_year)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE cgpa = VALUES(cgpa), branch = VALUES(branch),
                             graduation_year = VALUES(graduation_year)`,
    [req.user.id, cgpa, branch, graduationYear]
  );

  const profile = await findProfile(req.user.id);
  if (skills) await replaceStudentSkills(profile.id, skills);

  res.json({ success: true, profile: { ...profile, resume_text: undefined, skills: await getStudentSkills(profile.id) } });
});

export const uploadResumeFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('Please upload a PDF in the "resume" field', 400);

  const profile = await findProfile(req.user.id);
  if (!profile) throw new AppError('Create your profile first (PUT /api/students/profile)', 400);

  const text = await extractPdfText(req.file.path);
  const { skills, experienceYears, method } = await analyzeResume(text);

  await pool.query(
    `UPDATE student_profiles
     SET resume_path = ?, resume_text = ?, resume_parsed_at = NOW(), experience_years = ?
     WHERE id = ?`,
    [req.file.filename, text, experienceYears, profile.id]
  );
  await addStudentSkills(profile.id, skills);

  res.json({
    success: true,
    method, // "gemini" or "keyword"
    experienceYears,
    detectedSkills: skills,
    allSkills: await getStudentSkills(profile.id),
  });
});