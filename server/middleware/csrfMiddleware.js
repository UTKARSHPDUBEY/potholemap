import { getEnv } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isOriginAllowed(origin, req) {
  if (!origin) return false;

  const normalizedOrigin = origin.replace(/\/+$/, '');
  const env = getEnv();

  if (env.ALLOWED_ORIGINS.includes(normalizedOrigin)) {
    return true;
  }

  // Allow same-origin requests on Vercel (supports preview URLs without listing every preview hash)
  if (env.IS_VERCEL) {
    try {
      const originUrl = new URL(normalizedOrigin);
      const requestHost = req.get('x-forwarded-host') || req.get('host');
      if (originUrl.protocol === 'https:' && requestHost && originUrl.host === requestHost) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

function extractRequestOrigin(req) {
  const origin = req.get('origin');
  if (origin) return origin;

  const referer = req.get('referer');
  if (referer) {
    try {
      return new URL(referer).origin;
    } catch {
      return null;
    }
  }

  return null;
}

export function csrfMiddleware(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  // Browsers forbid cross-origin custom headers without an explicit CORS preflight approval,
  // and plain HTML <form> submissions cannot attach custom headers at all.
  const requestedWith = req.get('x-requested-with');
  if (!requestedWith) {
    return next(new AppError(403, 'CSRF_ERROR', 'Missing required request header'));
  }

  const origin = extractRequestOrigin(req);
  if (!isOriginAllowed(origin, req)) {
    return next(new AppError(403, 'CSRF_ERROR', 'Forbidden request origin'));
  }

  return next();
}
