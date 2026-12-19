import { pool } from '../config/db.js';

// Adds skills to a student (does not remove existing ones)
export async function addStudentSkills(studentId, names, conn = pool) {
  for (const name of names) {
    await conn.query('INSERT IGNORE INTO skills (name) VALUES (?)', [name]);
    await conn.query(
      'INSERT IGNORE INTO student_skills (student_id, skill_id) SELECT ?, id FROM skills WHERE name = ?',
      [studentId, name]
    );
  }
}

export async function replaceStudentSkills(studentId, names) {
  await pool.query('DELETE FROM student_skills WHERE student_id = ?', [studentId]);
  await addStudentSkills(studentId, names);
}

export async function getStudentSkills(studentId) {
  const [rows] = await pool.query(
    `SELECT s.name FROM student_skills ss
     JOIN skills s ON s.id = ss.skill_id
     WHERE ss.student_id = ? ORDER BY s.name`,
    [studentId]
  );
  return rows.map((r) => r.name);
}