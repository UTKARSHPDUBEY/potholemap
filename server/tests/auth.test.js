import bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../app.js';
import { BCRYPT_SALT_ROUNDS, RATE_LIMITS, ROLES } from '../config/constants.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { errorMiddleware } from '../middleware/errorMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { User } from '../models/User.js';
import { seedAdmin } from '../seed.js';

const ALLOWED_ORIGIN = 'http://localhost:5173';

function postWithCsrf(targetApp, path) {
  return request(targetApp)
    .post(path)
    .set('Origin', ALLOWED_ORIGIN)
    .set('X-Requested-With', 'XMLHttpRequest');
}

describe('Phase 1: Health, Auth, CSRF, and RBAC', () => {
  describe('GET /api/health', () => {
    it('returns { ok: true } with no extra fields', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ ok: true });
    });
  });

  describe('POST /api/auth/register', () => {
    it('registers a citizen, omits passwordHash, and sets an HttpOnly cookie', async () => {
      const res = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Asha Citizen',
        email: 'asha@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        name: 'Asha Citizen',
        email: 'asha@example.com',
        role: ROLES.CITIZEN,
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const setCookie = res.headers['set-cookie']?.[0] || '';
      expect(setCookie).toContain('potholemap_token=');
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Lax');
    });

    it('ignores role: admin in registration payload and forces citizen role', async () => {
      const res = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'StrongPassword123!',
        role: ROLES.ADMIN,
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe(ROLES.CITIZEN);

      const savedUser = await User.findOne({ email: 'sneaky@example.com' });
      expect(savedUser.role).toBe(ROLES.CITIZEN);
    });

    it('rejects duplicate email registration with 409', async () => {
      await postWithCsrf(app, '/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'StrongPassword123!',
      });

      const res = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Second User',
        email: 'dup@example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });

    it('rejects passwords shorter than 8 characters', async () => {
      const res = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Short Pass',
        email: 'short@example.com',
        password: 'short77',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects passwords longer than 72 UTF-8 bytes even if character length is under 72', async () => {
      // 20 4-byte emojis = 40 UTF-16 code units (< 72), 80 UTF-8 bytes (> 72)
      const multiBytePassword = '🔐'.repeat(20);
      const res = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Emoji Pass',
        email: 'bytes@example.com',
        password: multiBytePassword,
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login, GET /api/auth/me, and POST /api/auth/logout', () => {
    it('logs in, restores session via /me, and clears cookie on /logout', async () => {
      await postWithCsrf(app, '/api/auth/register').send({
        name: 'Ravi Kumar',
        email: 'ravi@example.com',
        password: 'ValidPassword123',
      });

      const loginRes = await postWithCsrf(app, '/api/auth/login').send({
        email: 'ravi@example.com',
        password: 'ValidPassword123',
      });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.email).toBe('ravi@example.com');
      expect(loginRes.body.user.passwordHash).toBeUndefined();

      const cookie = loginRes.headers['set-cookie'];
      expect(cookie?.[0]).toContain('HttpOnly');

      const meRes = await request(app).get('/api/auth/me').set('Cookie', cookie);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({
        name: 'Ravi Kumar',
        email: 'ravi@example.com',
        role: ROLES.CITIZEN,
      });

      const logoutRes = await postWithCsrf(app, '/api/auth/logout').set('Cookie', cookie);
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body).toEqual({ ok: true });

      const clearedCookie = logoutRes.headers['set-cookie']?.[0] || '';
      expect(clearedCookie).toContain('potholemap_token=;');

      const meAfterLogout = await request(app).get('/api/auth/me').set('Cookie', clearedCookie);
      expect(meAfterLogout.status).toBe(401);
    });

    it('rejects invalid credentials with 401', async () => {
      await postWithCsrf(app, '/api/auth/register').send({
        name: 'Valid User',
        email: 'valid@example.com',
        password: 'ValidPassword123',
      });

      const res = await postWithCsrf(app, '/api/auth/login').send({
        email: 'valid@example.com',
        password: 'WrongPassword123',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects unauthenticated GET /api/auth/me with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('CSRF middleware', () => {
    it('rejects state-changing requests with a disallowed Origin (403)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', 'https://evil.example')
        .set('X-Requested-With', 'XMLHttpRequest')
        .send({ email: 'a@example.com', password: 'ValidPassword123' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_ERROR');
    });

    it('rejects state-changing requests missing X-Requested-With header (403)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .send({ email: 'a@example.com', password: 'ValidPassword123' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_ERROR');
    });

    it('rejects state-changing requests missing Origin and Referer (403)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('X-Requested-With', 'XMLHttpRequest')
        .send({ email: 'a@example.com', password: 'ValidPassword123' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('CSRF_ERROR');
    });
  });

  describe('Role middleware (RBAC)', () => {
    function createProtectedTestApp() {
      const testApp = express();
      testApp.use(cookieParser());
      testApp.get('/admin-only', authMiddleware, requireRole(ROLES.ADMIN), (req, res) => {
        res.json({ ok: true, role: req.user.role });
      });
      testApp.use(errorMiddleware);
      return testApp;
    }

    it('returns 401 when unauthenticated, 403 for citizen, and 200 for seeded admin', async () => {
      const protectedApp = createProtectedTestApp();

      const unauthRes = await request(protectedApp).get('/admin-only');
      expect(unauthRes.status).toBe(401);

      // Register and login as citizen
      const citizenReg = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Citizen User',
        email: 'citizen-rbac@example.com',
        password: 'ValidPassword123',
      });
      const citizenCookie = citizenReg.headers['set-cookie'];

      const citizenRes = await request(protectedApp)
        .get('/admin-only')
        .set('Cookie', citizenCookie);
      expect(citizenRes.status).toBe(403);
      expect(citizenRes.body.error.code).toBe('FORBIDDEN');

      // Seed an admin directly in DB and log in
      const passwordHash = await bcrypt.hash('AdminPassword123!', BCRYPT_SALT_ROUNDS);
      await User.create({
        name: 'Seeded Admin',
        email: 'admin-rbac@example.com',
        passwordHash,
        role: ROLES.ADMIN,
      });

      const adminLogin = await postWithCsrf(app, '/api/auth/login').send({
        email: 'admin-rbac@example.com',
        password: 'AdminPassword123!',
      });
      const adminCookie = adminLogin.headers['set-cookie'];

      const adminRes = await request(protectedApp).get('/admin-only').set('Cookie', adminCookie);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body).toEqual({ ok: true, role: ROLES.ADMIN });
    });
  });

  describe('Rate limiting (Mongo TTL collection)', () => {
    it('blocks registration requests after exceeding the configured limit (429)', async () => {
      for (let i = 0; i < RATE_LIMITS.REGISTER.max; i += 1) {
        const res = await postWithCsrf(app, '/api/auth/register').send({
          name: `User ${i}`,
          email: `rate${i}@example.com`,
          password: 'ValidPassword123',
        });
        expect(res.status).toBe(201);
      }

      const blockedRes = await postWithCsrf(app, '/api/auth/register').send({
        name: 'Blocked User',
        email: 'blocked@example.com',
        password: 'ValidPassword123',
      });

      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.error.code).toBe('RATE_LIMITED');
      expect(blockedRes.headers['retry-after']).toBeDefined();
    });
  });

  describe('seedAdmin CLI helper', () => {
    it('creates an admin account idempotently and allows login with admin role', async () => {
      const firstRun = await seedAdmin({
        name: 'Primary Admin',
        email: 'seeded-admin@example.com',
        password: 'AdminSeedPassword123',
      });
      expect(firstRun).toEqual({ created: true, email: 'seeded-admin@example.com' });

      const secondRun = await seedAdmin({
        name: 'Primary Admin',
        email: 'seeded-admin@example.com',
        password: 'AdminSeedPassword123',
      });
      expect(secondRun).toEqual({ created: false, email: 'seeded-admin@example.com' });

      const loginRes = await postWithCsrf(app, '/api/auth/login').send({
        email: 'seeded-admin@example.com',
        password: 'AdminSeedPassword123',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.role).toBe(ROLES.ADMIN);
    });
  });

  describe('Malformed JSON error sanitization', () => {
    it('returns 400 INVALID_JSON without stack traces on malformed JSON body', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .set('Origin', ALLOWED_ORIGIN)
        .set('X-Requested-With', 'XMLHttpRequest')
        .set('Content-Type', 'application/json')
        .send('{"email":');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
      expect(res.body.error.stack).toBeUndefined();
    });
  });
});
