import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  const password_hash = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
    [name, email, password_hash, role]
  );

  const user = { id: result.insertId, name, email, role };
  res.status(201).json({ success: true, token: signToken(user), user });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
  const row = rows[0];

  // Same message for wrong email and wrong password (no user guessing)
  const ok = row && (await bcrypt.compare(password, row.password_hash));
  if (!ok) throw new AppError('Invalid email or password', 401);

  const user = { id: row.id, name: row.name, email: row.email, role: row.role };
  res.json({ success: true, token: signToken(user), user });
});

export const me = (req, res) => {
  res.json({ success: true, user: req.user });
};