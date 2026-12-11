import jwt from 'jsonwebtoken';
import { AUTH_COOKIE_NAME } from '../config/constants.js';
import { connectDb } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

export async function authMiddleware(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    const { JWT_SECRET } = getEnv();
    if (!JWT_SECRET) {
      return next(new Error('JWT_SECRET environment variable is not configured'));
    }

    const payload = jwt.verify(token, JWT_SECRET);
    await connectDb();

    const user = await User.findById(payload.sub);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Account no longer exists'));
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}
