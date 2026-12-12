import { z } from 'zod';
import {
  DESCRIPTION_MAX_LENGTH,
  ISSUE_TYPES,
  LOCATION_SOURCES,
  NEARBY_DEFAULT_RADIUS_M,
  NEARBY_MAX_RADIUS_M,
  REPORT_STATUSES,
  REPORTS_DEFAULT_LIMIT,
  REPORTS_DEFAULT_PAGE,
  REPORTS_MAX_LIMIT,
  SEVERITIES,
} from '../config/constants.js';

export const createReportSchema = z.object({
  issueType: z.enum(ISSUE_TYPES, {
    errorMap: () => ({ message: 'Select a valid issue type' }),
  }),
  severity: z.enum(SEVERITIES, {
    errorMap: () => ({ message: 'Select a valid severity level' }),
  }),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX_LENGTH,
      `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`
    )
    .optional()
    .default(''),
  photoUrl: z.string({ required_error: 'Photo URL is required' }).trim().url('Invalid photo URL'),
  lat: z.coerce
    .number({ invalid_type_error: 'Latitude must be a number' })
    .finite()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  lng: z.coerce
    .number({ invalid_type_error: 'Longitude must be a number' })
    .finite()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  locationSource: z.enum(LOCATION_SOURCES, {
    errorMap: () => ({ message: 'Location source must be device or manual' }),
  }),
});

export const nearbyQuerySchema = z.object({
  lat: z.coerce
    .number({ invalid_type_error: 'lat query parameter is required' })
    .finite()
    .min(-90, 'lat must be between -90 and 90')
    .max(90, 'lat must be between -90 and 90'),
  lng: z.coerce
    .number({ invalid_type_error: 'lng query parameter is required' })
    .finite()
    .min(-180, 'lng must be between -180 and 180')
    .max(180, 'lng must be between -180 and 180'),
  radius: z.coerce
    .number({ invalid_type_error: 'radius must be a number' })
    .finite()
    .min(1, 'radius must be at least 1 meter')
    .max(NEARBY_MAX_RADIUS_M, `radius must be at most ${NEARBY_MAX_RADIUS_M} meters`)
    .default(NEARBY_DEFAULT_RADIUS_M),
});

export const listReportsQuerySchema = z.object({
  status: z.enum(Object.values(REPORT_STATUSES)).optional(),
  issueType: z.enum(ISSUE_TYPES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  area: z.string().trim().max(100).optional(),
  bbox: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(REPORTS_DEFAULT_PAGE),
  limit: z.coerce.number().int().min(1).max(REPORTS_MAX_LIMIT).default(REPORTS_DEFAULT_LIMIT),
});

export const statsQuerySchema = z.object({
  area: z.string().trim().max(100).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(Object.values(REPORT_STATUSES), {
    errorMap: () => ({ message: 'Status must be open, in_progress, or resolved' }),
  }),
  completionPhotoUrl: z
    .string()
    .trim()
    .url('Completion photo URL must be a valid URL')
    .optional()
    .nullable(),
});
