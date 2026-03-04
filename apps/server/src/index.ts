import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { db, libsqlClient } from './db';
import { recorder } from './telemetry/recorder';
import { suggestionService } from './services/suggestionService';

import authRoutes from './routes/auth';
import profileRoutes from './routes/profiles';
import storyRoutes from './routes/stories';
import suggestionRoutes from './routes/suggestions';
import shareRoutes from './routes/share';
import quotaRoutes from './routes/quota';
import adminRoutes from './routes/admin';

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

async function bootstrap() {
  // Run migrations
  const migrationsFolder = path.resolve(__dirname, './db/migrations');
  await migrate(db, { migrationsFolder });
  console.log('✅ DB migrations applied');

  // Middleware
  app.use(cors({ origin: '*' }));
  app.use(express.json());
  app.use(morgan(':method :url :status :response-time ms'));

  // Request telemetry
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      if (!req.path.startsWith('/admin') && !req.path.startsWith('/uploads')) {
        recorder.track('api_request', undefined, {
          route: req.path, method: req.method,
          statusCode: res.statusCode, durationMs: Date.now() - start,
        });
      }
    });
    next();
  });

  // Static file serving for illustrations
  const uploadsDir = path.resolve(process.env.UPLOADS_DIR || './uploads');
  app.use('/uploads', express.static(uploadsDir));

  // Routes
  app.use('/auth', authRoutes);
  app.use('/profiles', profileRoutes);
  app.use('/stories', storyRoutes);
  app.use('/suggestions', suggestionRoutes);
  app.use('/s', shareRoutes);
  app.use('/quota', quotaRoutes);
  app.use('/admin', adminRoutes);
  app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

  app.listen(PORT, () => {
    console.log(`🚀 BedtimeStories API: http://localhost:${PORT}`);
    console.log(`📊 Metrics:            http://localhost:${PORT}/admin/metrics`);
    suggestionService.scheduleMidnightRefresh();
  });

  process.on('SIGTERM', () => { libsqlClient.close(); process.exit(0); });
  process.on('SIGINT',  () => { libsqlClient.close(); process.exit(0); });
}

bootstrap().catch((err) => {
  console.error('❌ Server failed to start:', err);
  process.exit(1);
});
