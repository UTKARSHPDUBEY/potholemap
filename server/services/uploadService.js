import { v2 as cloudinary } from 'cloudinary';
import {
  CLOUDINARY_TIMEOUT_MS,
  ROLES,
  UPLOAD_ALLOWED_FORMATS,
  UPLOAD_FOLDERS,
  UPLOAD_MAX_BYTES,
} from '../config/constants.js';
import { getEnv } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

function getConfiguredCloudinary() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = getEnv();
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError(
      500,
      'UPLOAD_CONFIG_ERROR',
      'Cloudinary environment variables are not configured'
    );
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  return {
    cloudName: CLOUDINARY_CLOUD_NAME,
    apiKey: CLOUDINARY_API_KEY,
    apiSecret: CLOUDINARY_API_SECRET,
  };
}

export function extractCloudinaryPublicId(assetUrl, cloudName) {
  let parsed;
  try {
    parsed = new URL(assetUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') {
    return null;
  }

  const expectedPrefix = `/${cloudName}/image/upload/`;
  if (!parsed.pathname.startsWith(expectedPrefix)) {
    return null;
  }

  let remainder = decodeURIComponent(parsed.pathname.slice(expectedPrefix.length));
  // Strip optional Cloudinary version prefix like v1734000000/
  remainder = remainder.replace(/^v\d+\//, '');
  if (!remainder || remainder.includes('..')) {
    return null;
  }

  const lastDotIndex = remainder.lastIndexOf('.');
  if (lastDotIndex <= 0) {
    return null;
  }

  return remainder.slice(0, lastDotIndex);
}

function withTimeout(promise, ms, label) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      reject(new AppError(504, 'UPSTREAM_TIMEOUT', `${label} timed out`));
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timerId));
}

export const uploadService = {
  createUploadSignature({ purpose, userRole }) {
    if (purpose === 'completion' && userRole !== ROLES.ADMIN) {
      throw new AppError(403, 'FORBIDDEN', 'Only admins can sign completion photo uploads');
    }

    const { cloudName, apiKey, apiSecret } = getConfiguredCloudinary();
    const folder = purpose === 'completion' ? UPLOAD_FOLDERS.COMPLETION : UPLOAD_FOLDERS.REPORT;
    const timestamp = Math.floor(Date.now() / 1000);
    const allowedFormats = UPLOAD_ALLOWED_FORMATS.join(',');

    // Signed parameters constrain folder and allowed formats on Cloudinary's Upload API;
    // size and final asset ownership/metadata are verified again in verifyAsset() before DB save.
    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder,
        allowed_formats: allowedFormats,
      },
      apiSecret
    );

    return {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      allowedFormats,
      maxBytes: UPLOAD_MAX_BYTES,
    };
  },

  async verifyAsset(assetUrl, expectedFolder = UPLOAD_FOLDERS.REPORT) {
    const { cloudName } = getConfiguredCloudinary();
    const publicId = extractCloudinaryPublicId(assetUrl, cloudName);

    if (!publicId || !publicId.startsWith(`${expectedFolder}/`)) {
      throw new AppError(
        400,
        'INVALID_PHOTO_URL',
        'Photo URL must reference an uploaded image in the configured PotholeMap folder'
      );
    }

    let resource;
    try {
      resource = await withTimeout(
        cloudinary.api.resource(publicId, { resource_type: 'image' }),
        CLOUDINARY_TIMEOUT_MS,
        'Cloudinary verification'
      );
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError(400, 'INVALID_PHOTO_ASSET', 'Uploaded photo could not be verified');
    }

    const format = String(resource?.format || '').toLowerCase();
    const bytes = Number(resource?.bytes || 0);

    if (resource?.resource_type !== 'image' || !UPLOAD_ALLOWED_FORMATS.includes(format)) {
      throw new AppError(400, 'INVALID_PHOTO_FORMAT', 'Uploaded photo must be JPG, PNG, or WebP');
    }

    if (!Number.isFinite(bytes) || bytes <= 0 || bytes > UPLOAD_MAX_BYTES) {
      throw new AppError(400, 'INVALID_PHOTO_SIZE', 'Uploaded photo must be 5 MB or smaller');
    }

    return {
      publicId: resource.public_id,
      format,
      bytes,
      secureUrl: resource.secure_url || assetUrl,
    };
  },
};
