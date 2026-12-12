import { AUTH_COOKIE_NAME, JWT_COOKIE_MAX_AGE_MS } from '../config/constants.js';
import { connectDb } from '../config/db.js';
import { getEnv } from '../config/env.js';
import { loginUser, registerCitizen } from '../services/authService.js';

function getCookieOptions() {
  const { IS_PROD, IS_VERCEL } = getEnv();
  return {
    httpOnly: true,
    secure: IS_PROD || IS_VERCEL,
    sameSite: 'lax',
    path: '/',
  };
}

export async function register(req, res, next) {
  try {
    await connectDb();
    const { user, token } = await registerCitizen(req.body);

    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getCookieOptions(),
      maxAge: JWT_COOKIE_MAX_AGE_MS,
    });

    return res.status(201).json({ user });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    await connectDb();
    const { user, token } = await loginUser(req.body);

    res.cookie(AUTH_COOKIE_NAME, token, {
      ...getCookieOptions(),
      maxAge: JWT_COOKIE_MAX_AGE_MS,
    });

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  return res.status(200).json({ ok: true });
}

export function me(req, res) {
  return res.status(200).json({ user: req.user });
}
