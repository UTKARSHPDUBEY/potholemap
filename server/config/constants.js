export const ROLES = Object.freeze({
  CITIZEN: 'citizen',
  ADMIN: 'admin',
});

export const ISSUE_TYPES = Object.freeze([
  'pothole',
  'streetlight',
  'manhole',
  'waterlogging',
  'other',
]);

export const SEVERITIES = Object.freeze(['low', 'medium', 'high', 'critical']);

export const REPORT_STATUSES = Object.freeze({
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
});

export const LOCATION_SOURCES = Object.freeze(['device', 'manual']);

export const AUTH_COOKIE_NAME = 'potholemap_token';
export const JWT_EXPIRES_IN = '1h';
export const JWT_COOKIE_MAX_AGE_MS = 60 * 60 * 1000;

export const BCRYPT_SALT_ROUNDS = 12;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export const DESCRIPTION_MAX_LENGTH = 500;

export const NEARBY_DEFAULT_RADIUS_M = 25;
export const NEARBY_MAX_RADIUS_M = 1000;
export const NEARBY_MAX_RESULTS = 10;

export const REPORTS_DEFAULT_PAGE = 1;
export const REPORTS_DEFAULT_LIMIT = 20;
export const REPORTS_MAX_LIMIT = 50;
export const MAP_BBOX_MAX_LIMIT = 200;

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_ALLOWED_FORMATS = Object.freeze(['jpg', 'jpeg', 'png', 'webp']);
export const UPLOAD_FOLDERS = Object.freeze({
  REPORT: 'potholemap/reports',
  COMPLETION: 'potholemap/completions',
});

export const DB_CONNECT_TIMEOUT_MS = 10000;
export const DB_SOCKET_TIMEOUT_MS = 20000;
export const NOMINATIM_TIMEOUT_MS = 4000;
export const CLOUDINARY_TIMEOUT_MS = 8000;
export const GEOCODE_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const RATE_LIMITS = Object.freeze({
  LOGIN: { prefix: 'login', windowMs: 15 * 60 * 1000, max: 10 },
  REGISTER: { prefix: 'register', windowMs: 60 * 60 * 1000, max: 5 },
  UPLOAD_SIGN: { prefix: 'upload-sign', windowMs: 15 * 60 * 1000, max: 30 },
  REPORT_CREATE: { prefix: 'report-create', windowMs: 60 * 60 * 1000, max: 20 },
});
