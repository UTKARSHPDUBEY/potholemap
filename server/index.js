import app from './app.js';
import { connectDb } from './config/db.js';
import { validateEnv } from './config/env.js';

async function startServer() {
  const env = validateEnv();
  await connectDb();

  app.listen(env.PORT, () => {
    console.log(`PotholeMap API listening on http://localhost:${env.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
