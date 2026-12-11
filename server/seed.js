import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { BCRYPT_SALT_ROUNDS, ROLES } from './config/constants.js';
import { connectDb } from './config/db.js';
import { getEnv, validateEnv } from './config/env.js';
import { User } from './models/User.js';
import { passwordSchema } from './validators/authValidators.js';

export async function seedAdmin({ name: rawName, email: rawEmail, password } = {}) {
  const env = process.env.NODE_ENV === 'test' ? getEnv() : validateEnv({ requireSeed: true });

  const adminName = (rawName ?? env.ADMIN_NAME).trim();
  const adminEmail = (rawEmail ?? env.ADMIN_EMAIL).trim().toLowerCase();
  const adminPassword = password ?? env.ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD are required');
  }

  const passwordCheck = passwordSchema.safeParse(adminPassword);
  if (!passwordCheck.success) {
    throw new Error(`Invalid ADMIN_PASSWORD: ${passwordCheck.error.issues[0]?.message}`);
  }

  await connectDb();

  const existing = await User.findOne({ email: adminEmail });
  if (existing) {
    if (existing.role === ROLES.ADMIN) {
      return { created: false, email: adminEmail };
    }
    throw new Error(`Cannot seed admin: a citizen account already exists for ${adminEmail}`);
  }

  const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS);
  await User.create({
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: ROLES.ADMIN,
  });

  return { created: true, email: adminEmail };
}

const isCliEntry = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isCliEntry) {
  seedAdmin()
    .then(({ created, email }) => {
      console.log(
        created ? `Seeded admin account for ${email}` : `Admin account already exists for ${email}`
      );
    })
    .catch((err) => {
      console.error('Admin seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    });
}
