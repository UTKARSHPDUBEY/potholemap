import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { csrfMiddleware, isOriginAllowed } from './middleware/csrfMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';

const app = express();

// Vercel terminates TLS and passes the client IP via one proxy hop
app.set('trust proxy', 1);

app.use(helmet());

app.use(
  cors((req, callback) => {
    const origin = req.get('origin');
    if (!origin) {
      return callback(null, { origin: false, credentials: true });
    }
    if (isOriginAllowed(origin, req)) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(null, { origin: false, credentials: true });
  })
);

app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

// Liveness probe: no DB access, no secrets, no version/env info
app.get('/api/health', (_req, res) => {
  res.status(200).json({ ok: true });
});

app.use('/api', csrfMiddleware);
app.use('/api/auth', authRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/reports', reportRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
