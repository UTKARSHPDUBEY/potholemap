import bcrypt from 'bcrypt';
import { v2 as cloudinary } from 'cloudinary';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../app.js';
import {
  BCRYPT_SALT_ROUNDS,
  MAP_BBOX_MAX_LIMIT,
  ROLES,
  UPLOAD_MAX_BYTES,
} from '../config/constants.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';

const ALLOWED_ORIGIN = 'http://localhost:5173';
const VALID_CLOUD_URL =
  'https://res.cloudinary.com/test-cloud/image/upload/v1734000000/potholemap/reports/sample.jpg';

function postWithCsrf(path) {
  return request(app)
    .post(path)
    .set('Origin', ALLOWED_ORIGIN)
    .set('X-Requested-With', 'XMLHttpRequest');
}

async function registerCitizen(email = 'citizen-r@example.com') {
  const res = await postWithCsrf('/api/auth/register').send({
    name: 'Citizen Reporter',
    email,
    password: 'ValidPassword123',
  });
  return {
    cookie: res.headers['set-cookie'],
    user: res.body.user,
  };
}

async function createAdminAndLogin(email = 'admin-r@example.com') {
  const passwordHash = await bcrypt.hash('AdminPassword123!', BCRYPT_SALT_ROUNDS);
  await User.create({
    name: 'Seeded Admin',
    email,
    passwordHash,
    role: ROLES.ADMIN,
  });

  const res = await postWithCsrf('/api/auth/login').send({
    email,
    password: 'AdminPassword123!',
  });
  return {
    cookie: res.headers['set-cookie'],
    user: res.body.user,
  };
}

describe('Phase 2: Uploads, Geocoding, Reports, Nearby ($geoNear), and Bbox', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('POST /api/uploads/sign', () => {
    it('requires authentication (401) and signs report upload for citizen without leaking secret', async () => {
      const unauth = await postWithCsrf('/api/uploads/sign').send({ purpose: 'report' });
      expect(unauth.status).toBe(401);

      const { cookie } = await registerCitizen();
      const res = await postWithCsrf('/api/uploads/sign')
        .set('Cookie', cookie)
        .send({ purpose: 'report' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        cloudName: 'test-cloud',
        apiKey: 'test-api-key',
        folder: 'potholemap/reports',
        allowedFormats: 'jpg,jpeg,png,webp',
        maxBytes: UPLOAD_MAX_BYTES,
      });
      expect(res.body.signature).toBeTypeOf('string');
      expect(res.body.apiSecret).toBeUndefined();
    });

    it('forbids citizen from signing completion uploads (403) and allows admin', async () => {
      const { cookie: citizenCookie } = await registerCitizen('cit-sign@example.com');
      const citizenRes = await postWithCsrf('/api/uploads/sign')
        .set('Cookie', citizenCookie)
        .send({ purpose: 'completion' });
      expect(citizenRes.status).toBe(403);

      const { cookie: adminCookie } = await createAdminAndLogin();
      const adminRes = await postWithCsrf('/api/uploads/sign')
        .set('Cookie', adminCookie)
        .send({ purpose: 'completion' });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.folder).toBe('potholemap/completions');
    });
  });

  describe('POST /api/reports', () => {
    it('creates a report with verified Cloudinary asset, GeoJSON coords, city, locationSource, and caches geocode', async () => {
      const { cookie } = await registerCitizen();

      vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({
        public_id: 'potholemap/reports/sample',
        resource_type: 'image',
        format: 'jpg',
        bytes: 450000,
        secure_url: VALID_CLOUD_URL,
      });

      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          address: {
            suburb: 'Indiranagar',
            city: 'Bengaluru',
          },
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const res = await postWithCsrf('/api/reports').set('Cookie', cookie).send({
        issueType: 'pothole',
        severity: 'high',
        description: 'Deep pothole near main junction',
        photoUrl: VALID_CLOUD_URL,
        lat: 12.9716,
        lng: 77.6412,
        locationSource: 'device',
      });

      expect(res.status).toBe(201);
      expect(res.body.report).toMatchObject({
        issueType: 'pothole',
        severity: 'high',
        description: 'Deep pothole near main junction',
        photoUrl: VALID_CLOUD_URL,
        areaName: 'Indiranagar',
        city: 'Bengaluru',
        locationSource: 'device',
        status: 'open',
        location: {
          type: 'Point',
          coordinates: [77.6412, 12.9716],
        },
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // Second submission at same rounded coordinates hits GeocodeCache without calling Nominatim
      const secondRes = await postWithCsrf('/api/reports').set('Cookie', cookie).send({
        issueType: 'streetlight',
        severity: 'medium',
        photoUrl: VALID_CLOUD_URL,
        lat: 12.97161,
        lng: 77.64121,
        locationSource: 'manual',
      });
      expect(secondRes.status).toBe(201);
      expect(secondRes.body.report.areaName).toBe('Indiranagar');
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('still creates report with areaName: null and city: null if Nominatim times out or fails', async () => {
      const { cookie } = await registerCitizen('geo-fail@example.com');

      vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({
        public_id: 'potholemap/reports/sample',
        resource_type: 'image',
        format: 'webp',
        bytes: 120000,
        secure_url: VALID_CLOUD_URL,
      });

      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Request timed out')));

      const res = await postWithCsrf('/api/reports').set('Cookie', cookie).send({
        issueType: 'manhole',
        severity: 'critical',
        photoUrl: VALID_CLOUD_URL,
        lat: 28.6139,
        lng: 77.209,
        locationSource: 'manual',
      });

      expect(res.status).toBe(201);
      expect(res.body.report.areaName).toBeNull();
      expect(res.body.report.city).toBeNull();
      expect(res.body.report.locationSource).toBe('manual');
    });

    it('rejects non-citizen (admin) report creation (403) and unverified/external photo URLs (400)', async () => {
      const { cookie: adminCookie } = await createAdminAndLogin('admin-create@example.com');
      const adminRes = await postWithCsrf('/api/reports').set('Cookie', adminCookie).send({
        issueType: 'pothole',
        severity: 'low',
        photoUrl: VALID_CLOUD_URL,
        lat: 12.97,
        lng: 77.64,
        locationSource: 'device',
      });
      expect(adminRes.status).toBe(403);

      const { cookie: citizenCookie } = await registerCitizen('bad-photo@example.com');
      const externalUrlRes = await postWithCsrf('/api/reports').set('Cookie', citizenCookie).send({
        issueType: 'pothole',
        severity: 'low',
        photoUrl: 'https://evil.example/fake.jpg',
        lat: 12.97,
        lng: 77.64,
        locationSource: 'device',
      });
      expect(externalUrlRes.status).toBe(400);
      expect(externalUrlRes.body.error.code).toBe('INVALID_PHOTO_URL');

      // Oversized Cloudinary asset (> 5 MB)
      vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({
        public_id: 'potholemap/reports/sample',
        resource_type: 'image',
        format: 'jpg',
        bytes: UPLOAD_MAX_BYTES + 1,
        secure_url: VALID_CLOUD_URL,
      });

      const oversizedRes = await postWithCsrf('/api/reports').set('Cookie', citizenCookie).send({
        issueType: 'pothole',
        severity: 'low',
        photoUrl: VALID_CLOUD_URL,
        lat: 12.97,
        lng: 77.64,
        locationSource: 'device',
      });
      expect(oversizedRes.status).toBe(400);
      expect(oversizedRes.body.error.code).toBe('INVALID_PHOTO_SIZE');
    });
  });

  describe('GET /api/reports/nearby ($geoNear)', () => {
    it('returns open and in_progress reports within radius and excludes resolved or distant ones', async () => {
      const { user } = await registerCitizen('nearby@example.com');
      await Report.init();

      await Report.create([
        {
          issueType: 'pothole',
          severity: 'high',
          photoUrl: VALID_CLOUD_URL,
          location: { type: 'Point', coordinates: [77.6412, 12.9716] },
          locationSource: 'device',
          status: 'open',
          submittedBy: user.id,
        },
        {
          issueType: 'waterlogging',
          severity: 'medium',
          photoUrl: VALID_CLOUD_URL,
          // ~10m north
          location: { type: 'Point', coordinates: [77.6412, 12.97169] },
          locationSource: 'manual',
          status: 'in_progress',
          submittedBy: user.id,
        },
        {
          issueType: 'manhole',
          severity: 'critical',
          photoUrl: VALID_CLOUD_URL,
          // same point, but resolved -> excluded
          location: { type: 'Point', coordinates: [77.6412, 12.9716] },
          locationSource: 'device',
          status: 'resolved',
          submittedBy: user.id,
        },
        {
          issueType: 'other',
          severity: 'low',
          photoUrl: VALID_CLOUD_URL,
          // ~500m away -> excluded at default 25m
          location: { type: 'Point', coordinates: [77.646, 12.9716] },
          locationSource: 'device',
          status: 'open',
          submittedBy: user.id,
        },
      ]);

      const res = await request(app).get('/api/reports/nearby?lat=12.9716&lng=77.6412');
      expect(res.status).toBe(200);
      expect(res.body.reports).toHaveLength(2);
      expect(res.body.reports[0].distanceMeters).toBeDefined();

      const tooWide = await request(app).get(
        '/api/reports/nearby?lat=12.9716&lng=77.6412&radius=1500'
      );
      expect(tooWide.status).toBe(400);
    });
  });

  describe('GET /api/reports (pagination & bbox) and GET /api/reports/:id', () => {
    it('enforces list limit max 50 and caps bbox slim payload at 200 markers', async () => {
      const { user } = await registerCitizen('bbox@example.com');
      await Report.init();

      const docs = Array.from({ length: MAP_BBOX_MAX_LIMIT + 5 }, (_, i) => ({
        issueType: 'pothole',
        severity: 'medium',
        description: `Report #${i}`,
        photoUrl: VALID_CLOUD_URL,
        location: {
          type: 'Point',
          coordinates: [77.6 + (i % 10) * 0.001, 12.9 + Math.floor(i / 10) * 0.001],
        },
        areaName: 'Test Locality',
        city: 'Test City',
        locationSource: 'device',
        status: 'open',
        submittedBy: user.id,
      }));
      const inserted = await Report.insertMany(docs);

      // Over-limit pagination rejected
      const overLimit = await request(app).get('/api/reports?limit=51');
      expect(overLimit.status).toBe(400);

      // Default pagination
      const pageRes = await request(app).get('/api/reports');
      expect(pageRes.status).toBe(200);
      expect(pageRes.body.reports).toHaveLength(20);
      expect(pageRes.body.pagination.total).toBe(MAP_BBOX_MAX_LIMIT + 5);

      // Bbox query capped at 200 with slim payload
      const bboxRes = await request(app).get('/api/reports?bbox=77.5,12.8,77.7,13.1');
      expect(bboxRes.status).toBe(200);
      expect(bboxRes.body.reports).toHaveLength(MAP_BBOX_MAX_LIMIT);
      expect(bboxRes.body.meta).toEqual({
        count: MAP_BBOX_MAX_LIMIT,
        limit: MAP_BBOX_MAX_LIMIT,
        capped: true,
      });

      const sampleItem = bboxRes.body.reports[0];
      expect(Object.keys(sampleItem).sort()).toEqual([
        '_id',
        'issueType',
        'location',
        'severity',
        'status',
      ]);
      expect(sampleItem.description).toBeUndefined();
      expect(sampleItem.photoUrl).toBeUndefined();

      // Detail endpoint
      const detailRes = await request(app).get(`/api/reports/${inserted[0]._id}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.report.description).toBe('Report #0');
      expect(detailRes.body.report.submittedBy).toEqual({
        _id: user.id,
        name: 'Citizen Reporter',
      });
    });

    it('returns 400 for invalid report ID and 404 for missing report', async () => {
      const badId = await request(app).get('/api/reports/not-an-objectid');
      expect(badId.status).toBe(400);

      const missingId = await request(app).get('/api/reports/65f000000000000000000000');
      expect(missingId.status).toBe(404);
    });
  });
});
