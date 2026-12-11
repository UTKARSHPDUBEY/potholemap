export const ROLES = Object.freeze({
  CITIZEN: 'citizen',
  ADMIN: 'admin',
});

export const AUTH_COOKIE_NAME = 'potholemap_token';
export const JWT_EXPIRES_IN = '1h';
export const JWT_COOKIE_MAX_AGE_MS = 60 * 60 * 1000;

export const BCRYPT_SALT_ROUNDS = 12;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_BYTES = 72;

export const DB_CONNECT_TIMEOUT_MS = 10000;
export const DB_SOCKET_TIMEOUT_MS = 20000;

export const RATE_LIMITS = Object.freeze({
  LOGIN: { prefix: 'login', windowMs: 15 * 60 * 1000, max: 10 },
  REGISTER: { prefix: 'register', windowMs: 60 * 60 * 1000, max: 5 },
});
