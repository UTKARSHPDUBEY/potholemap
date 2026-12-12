import { z } from 'zod';

export const signUploadSchema = z.object({
  purpose: z.enum(['report', 'completion']).default('report'),
});
