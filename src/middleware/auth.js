import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Checks the token and loads the user into req.user
export const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication required', 401);
  }

  const payload = jwt.verify(token, env.JWT_SECRET);
  const [rows] = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [payload.id]
  );
  if (rows.length === 0) throw new AppError('User no longer exists', 401);

  req.user = rows[0];
  next();
});

// Usage: authorize('RECRUITER', 'ADMIN')
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to do this', 403));
  }
  next();
};