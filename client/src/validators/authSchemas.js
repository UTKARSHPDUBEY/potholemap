import { z } from 'zod';

const utf8Encoder = new TextEncoder();

export function getUtf8ByteLength(value) {
  return utf8Encoder.encode(value).length;
}

export const registerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .max(100, 'Full name must be 100 characters or fewer'),
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((val) => getUtf8ByteLength(val) <= 72, 'Password must be at most 72 UTF-8 bytes'),
});

export const loginFormSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});
