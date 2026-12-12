import bcrypt from 'bcrypt';
import { v2 as cloudinary } from 'cloudinary';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import { BCRYPT_SALT_ROUNDS, ROLES } from '../config/constants.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';

const ALLOWED_ORIGIN = 'http://localhost:5173';
const VALID_REPORT_URL =
  'https://res.cloudinary.com/test-cloud/image/upload/v1734000000/potholemap/reports/before.jpg';
const VALID_COMPLETION_URL =
  'https://res.cloudinary.com/test-cloud/image/upload/v1734000000/potholemap/completions/after.jpg';

function withCsrf(req) {
  return req.set('Origin', ALLOWED_ORIGIN).set('X-Requested-With', 'XMLHttpRequest');
}

async function registerCitizen(email) {
  const res = await withCsrf(request(app).post('/api/auth/register')).send({
    name: `Citizen ${email}`,
    email,
    password: 'ValidPassword123',
  });
  return { cookie: res.headers['set-cookie'], user: res.body.user };
}

async function createAdminAndLogin(email = 'admin-p3@example.com') {
  const passwordHash = await bcrypt.hash('AdminPassword123!', BCRYPT_SALT_ROUNDS);
  await User.create({
    name: 'Dashboard Admin',
    email,
    passwordHash,
    role: ROLES.ADMIN,
  });

  const res = await withCsrf(request(app).post('/api/auth/login')).send({
    email,
    password: 'AdminPassword123!',
  });
  return { cookie: res.headers['set-cookie'], user: res.body.user };
}

async function seedReport(userId, overrides = {}) {
  return Report.create({
    issueType: 'pothole',
    severity: 'high',
    description: 'Road damage',
    photoUrl: VALID_REPORT_URL,
    location: { type: 'Point', coordinates: [77.6412, 12.9716] },
    areaName: 'Indiranagar',
    city: 'Bengaluru',
    locationSource: 'device',
    status: 'open',
    submittedBy: userId,
    ...overrides,
  });
}

describe('Phase 3: Admin Dashboard API, Filters, Stats & Upvotes', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('PATCH /api/reports/:id/status', () => {
    it('allows admin to transition status, verify completionPhotoUrl, set resolvedAt, and clear on reopen', async () => {
      const { user: citizen, cookie: citizenCookie } = await registerCitizen('author@example.com');
      const { cookie: adminCookie } = await createAdminAndLogin();
      const report = await seedReport(citizen.id);

      // Citizen cannot update status
      const forbiddenRes = await withCsrf(
        request(app).patch(`/api/reports/${report._id}/status`).set('Cookie', citizenCookie)
      ).send({ status: 'in_progress' });
      expect(forbiddenRes.status).toBe(403);

      // Move to in_progress
      const inProgRes = await withCsrf(
        request(app).patch(`/api/reports/${report._id}/status`).set('Cookie', adminCookie)
      ).send({ status: 'in_progress' });
      expect(inProgRes.status).toBe(200);
      expect(inProgRes.body.report.status).toBe('in_progress');
      expect(inProgRes.body.report.resolvedAt).toBeNull();

      // Resolve with verified completion photo in completions folder
      vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({
        public_id: 'potholemap/completions/after',
        resource_type: 'image',
        format: 'jpg',
        bytes: 250000,
        secure_url: VALID_COMPLETION_URL,
      });

      const resolvedRes = await withCsrf(
        request(app).patch(`/api/reports/${report._id}/status`).set('Cookie', adminCookie)
      ).send({ status: 'resolved', completionPhotoUrl: VALID_COMPLETION_URL });

      expect(resolvedRes.status).toBe(200);
      expect(resolvedRes.body.report.status).toBe('resolved');
      expect(resolvedRes.body.report.completionPhotoUrl).toBe(VALID_COMPLETION_URL);
      expect(resolvedRes.body.report.resolvedAt).toBeTruthy();

      // Reopen -> resolvedAt cleared
      const reopenRes = await withCsrf(
        request(app).patch(`/api/reports/${report._id}/status`).set('Cookie', adminCookie)
      ).send({ status: 'open' });
      expect(reopenRes.status).toBe(200);
      expect(reopenRes.body.report.status).toBe('open');
      expect(reopenRes.body.report.resolvedAt).toBeNull();
    });

    it('rejects completionPhotoUrl pointing to wrong folder (reports instead of completions)', async () => {
      const { user: citizen } = await registerCitizen('wrongfolder@example.com');
      const { cookie: adminCookie } = await createAdminAndLogin('admin-wf@example.com');
      const report = await seedReport(citizen.id);

      const res = await withCsrf(
        request(app).patch(`/api/reports/${report._id}/status`).set('Cookie', adminCookie)
      ).send({ status: 'resolved', completionPhotoUrl: VALID_REPORT_URL });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_PHOTO_URL');
    });
  });

  describe('DELETE /api/reports/:id', () => {
    it('forbids citizen (403) and lets admin delete spam reports', async () => {
      const { user: citizen, cookie: citizenCookie } = await registerCitizen('delcit@example.com');
      const { cookie: adminCookie } = await createAdminAndLogin('admin-del@example.com');
      const report = await seedReport(citizen.id);

      const citizenDel = await withCsrf(
        request(app).delete(`/api/reports/${report._id}`).set('Cookie', citizenCookie)
      );
      expect(citizenDel.status).toBe(403);

      const adminDel = await withCsrf(
        request(app).delete(`/api/reports/${report._id}`).set('Cookie', adminCookie)
      );
      expect(adminDel.status).toBe(200);
      expect(adminDel.body).toEqual({ ok: true, deletedId: report._id.toString() });

      const afterGet = await request(app).get(`/api/reports/${report._id}`);
      expect(afterGet.status).toBe(404);
    });
  });

  describe('GET /api/reports/stats', () => {
    it('enforces admin role (403 for citizen) and aggregates status counts, top areas, and this month', async () => {
      const { user: citizen, cookie: citizenCookie } = await registerCitizen('statcit@example.com');
      const { cookie: adminCookie } = await createAdminAndLogin('admin-stat@example.com');

      const citizenRes = await request(app).get('/api/reports/stats').set('Cookie', citizenCookie);
      expect(citizenRes.status).toBe(403);

      const lastYear = new Date();
      lastYear.setUTCFullYear(lastYear.getUTCFullYear() - 1);

      await Report.insertMany([
        {
          issueType: 'pothole',
          severity: 'high',
          photoUrl: VALID_REPORT_URL,
          location: { type: 'Point', coordinates: [77.64, 12.97] },
          areaName: 'Koramangala',
          locationSource: 'device',
          status: 'open',
          submittedBy: citizen.id,
        },
        {
          issueType: 'streetlight',
          severity: 'medium',
          photoUrl: VALID_REPORT_URL,
          location: { type: 'Point', coordinates: [77.64, 12.97] },
          areaName: 'Koramangala',
          locationSource: 'device',
          status: 'in_progress',
          submittedBy: citizen.id,
        },
        {
          issueType: 'manhole',
          severity: 'critical',
          photoUrl: VALID_REPORT_URL,
          location: { type: 'Point', coordinates: [77.65, 12.98] },
          areaName: null, // excluded from topAreas
          locationSource: 'manual',
          status: 'resolved',
          resolvedAt: new Date(),
          submittedBy: citizen.id,
          createdAt: lastYear,
          updatedAt: lastYear,
        },
      ]);

      const statsRes = await request(app).get('/api/reports/stats').set('Cookie', adminCookie);
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.stats).toEqual({
        total: 3,
        thisMonth: 2,
        countsByStatus: {
          open: 1,
          in_progress: 1,
          resolved: 1,
        },
        topAreas: [{ areaName: 'Koramangala', count: 2 }],
      });

      const filteredStats = await request(app)
        .get('/api/reports/stats?area=Koramangala')
        .set('Cookie', adminCookie);
      expect(filteredStats.status).toBe(200);
      expect(filteredStats.body.stats.total).toBe(2);
    });
  });

  describe('Shared filters on GET /api/reports', () => {
    it('filters both list and bbox results by status, issueType, severity, and area', async () => {
      const { user: citizen } = await registerCitizen('filtercit@example.com');
      await seedReport(citizen.id, {
        issueType: 'pothole',
        severity: 'critical',
        status: 'open',
        areaName: 'Jayanagar',
      });
      await seedReport(citizen.id, {
        issueType: 'streetlight',
        severity: 'low',
        status: 'resolved',
        areaName: 'Whitefield',
      });

      const listFiltered = await request(app).get(
        '/api/reports?status=open&issueType=pothole&severity=critical&area=Jaya'
      );
      expect(listFiltered.status).toBe(200);
      expect(listFiltered.body.reports).toHaveLength(1);
      expect(listFiltered.body.reports[0].areaName).toBe('Jayanagar');

      const bboxFiltered = await request(app).get(
        '/api/reports?bbox=77.5,12.8,77.8,13.1&status=resolved&issueType=streetlight'
      );
      expect(bboxFiltered.status).toBe(200);
      expect(bboxFiltered.body.reports).toHaveLength(1);
      expect(bboxFiltered.body.reports[0].status).toBe('resolved');
    });
  });

  describe('POST /api/reports/:id/upvote', () => {
    it('blocks unauthenticated (401), admin (403), and self-upvotes (403), and enforces $addToSet uniqueness', async () => {
      const { user: author, cookie: authorCookie } = await registerCitizen('author-up@example.com');
      const { cookie: voter1Cookie } = await registerCitizen('voter1@example.com');
      const { cookie: voter2Cookie } = await registerCitizen('voter2@example.com');
      const { cookie: adminCookie } = await createAdminAndLogin('admin-up@example.com');

      const report = await seedReport(author.id);

      const unauthRes = await withCsrf(request(app).post(`/api/reports/${report._id}/upvote`));
      expect(unauthRes.status).toBe(401);

      const adminRes = await withCsrf(
        request(app).post(`/api/reports/${report._id}/upvote`).set('Cookie', adminCookie)
      );
      expect(adminRes.status).toBe(403);

      // Self-upvote blocked on server
      const selfRes = await withCsrf(
        request(app).post(`/api/reports/${report._id}/upvote`).set('Cookie', authorCookie)
      );
      expect(selfRes.status).toBe(403);
      expect(selfRes.body.error.code).toBe('SELF_UPVOTE_FORBIDDEN');

      // First vote by voter1
      const firstVote = await withCsrf(
        request(app).post(`/api/reports/${report._id}/upvote`).set('Cookie', voter1Cookie)
      );
      expect(firstVote.status).toBe(200);
      expect(firstVote.body.upvoteCount).toBe(1);
      expect(firstVote.body.upvoted).toBe(true);

      // Duplicate vote by voter1 -> count remains 1
      const duplicateVote = await withCsrf(
        request(app).post(`/api/reports/${report._id}/upvote`).set('Cookie', voter1Cookie)
      );
      expect(duplicateVote.status).toBe(200);
      expect(duplicateVote.body.upvoteCount).toBe(1);

      // Second distinct citizen votes -> count becomes 2
      const secondVoter = await withCsrf(
        request(app).post(`/api/reports/${report._id}/upvote`).set('Cookie', voter2Cookie)
      );
      expect(secondVoter.status).toBe(200);
      expect(secondVoter.body.upvoteCount).toBe(2);
    });
  });
});
