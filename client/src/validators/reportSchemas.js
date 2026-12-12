import { z } from 'zod';

export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const DESCRIPTION_MAX_LENGTH = 500;

export const reportFormSchema = z.object({
  issueType: z.enum(['pothole', 'streetlight', 'manhole', 'waterlogging', 'other'], {
    errorMap: () => ({ message: 'Please select an issue type' }),
  }),
  severity: z.enum(['low', 'medium', 'high', 'critical'], {
    errorMap: () => ({ message: 'Please select a severity level' }),
  }),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX_LENGTH,
      `Description must be ${DESCRIPTION_MAX_LENGTH} characters or fewer`
    ),
  lat: z
    .number({ invalid_type_error: 'Please select a location on the map or use GPS' })
    .finite()
    .min(-90)
    .max(90),
  lng: z
    .number({ invalid_type_error: 'Please select a location on the map or use GPS' })
    .finite()
    .min(-180)
    .max(180),
  locationSource: z.enum(['device', 'manual']),
});

export function validatePhotoFile(file) {
  if (!file) {
    return 'Please attach 1 photo (JPG, PNG, or WebP, max 5 MB)';
  }
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported file type. Please choose a JPG, PNG, or WebP image.';
  }
  if (file.size <= 0 || file.size > UPLOAD_MAX_BYTES) {
    return 'Photo must be 5 MB or smaller.';
  }
  return '';
}
