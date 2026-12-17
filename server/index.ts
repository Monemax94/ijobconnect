import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isCloudinaryConfigured, syncStaticAssetsToCloudinary } from './cloudinary.ts';
import { connectMongo } from './db.ts';
import { getEmailDeliveryMode, hasSmtpConfigured, resolveSmtpConfig, verifySmtpConnection } from './mailer.ts';
import { createApiRouter } from './routes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnvFileSkippingEmpty(filePath: string): void {
  if (!fs.existsSync(filePath)) return;
  try {
    const parsed = dotenv.parse(fs.readFileSync(filePath, 'utf8'));
    for (const [key, value] of Object.entries(parsed)) {
      const existing = process.env[key];
      if ((!existing || !existing.trim()) && value.trim()) {
        process.env[key] = value.trim();
      }
    }
  } catch (err) {
    console.warn(`[Env] Unable to read ${filePath}:`, err instanceof Error ? err.message : err);
  }
}

// Load server/.env first, then fallback to root .env without letting empty keys block valid ones
loadEnvFileSkippingEmpty(path.resolve(__dirname, '.env'));
loadEnvFileSkippingEmpty(path.resolve(ROOT_DIR, '.env'));

function buildAllowedCorsOrigins(): Set<string> {
  const allowed = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);
  for (const raw of [process.env.CLIENT_URL, process.env.APP_URL, process.env.RENDER_EXTERNAL_URL]) {
    const val = raw?.trim();
    if (!val || val === 'MY_APP_URL') continue;
    try {
      const parsed = new URL(val);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        allowed.add(parsed.origin);
      }
    } catch {
      // Ignore invalid origin URLs
    }
  }
  return allowed;
}

async function startServer() {
  const app = express();
  const isUnified = process.env.UNIFIED_FULLSTACK === 'true';
  const port = Number(process.env.PORT) || (isUnified ? 3000 : 5000);
  const isProduction = process.env.NODE_ENV === 'production';
  const allowedOrigins = buildAllowedCorsOrigins();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // Origin-restricted CORS for standalone frontend <-> backend calls
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 16)) {
    console.warn(
      '[Auth] JWT_SECRET is not set (or < 16 chars) in production. Sessions will reset on instance restart.',
    );
  }

  // Connect to MongoDB (gracefully logs a warning if local mongod is offline)
  await connectMongo();

  const mailMode = getEmailDeliveryMode();
  if (mailMode === 'brevo' || mailMode === 'resend' || mailMode === 'sendgrid') {
    const check = await verifySmtpConnection();
    if (check.ok) {
      console.log(`[Mailer] Email delivery ready via HTTPS API (${mailMode})`);
    } else {
      console.warn(`[Mailer] Email delivery (${mailMode}) warning: ${check.error}`);
    }
  } else {
    const smtpCfg = resolveSmtpConfig();
    if (hasSmtpConfigured() && smtpCfg) {
      void verifySmtpConnection()
        .then((res) => {
          if (res.ok) {
            console.log(`[Mailer] SMTP ready (${smtpCfg.host}:${smtpCfg.port}, from: ${smtpCfg.from})`);
          } else {
            console.warn(
              `[Mailer] SMTP configured (${smtpCfg.host}:${smtpCfg.port}) but verification failed: ${res.error}`,
            );
          }
        })
        .catch((err) => {
          console.warn('[Mailer] SMTP verification warning:', err instanceof Error ? err.message : err);
        });
    } else {
      console.log('[Mailer] Email provider not configured — activation and reset links will print in terminal.');
    }
  }

  if (isCloudinaryConfigured()) {
    void syncStaticAssetsToCloudinary(false)
      .then((res) => {
        console.log(
          `[Cloudinary] Static assets ready (${Object.keys(res.urls).length} active, ${res.uploaded} newly uploaded)`,
        );
      })
      .catch((err) => {
        console.warn('[Cloudinary] Static asset sync warning:', err instanceof Error ? err.message : err);
      });
  } else {
    console.log('[Cloudinary] Not configured — set CLOUDINARY_* vars in .env for image and document uploads.');
  }

  // Mount API routes
  app.use('/api', createApiRouter());

  // Unknown API endpoints return JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Global error handler for Express routes (with graceful DB-offline fallback)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { name?: string; message?: string };
    if (
      errObj?.name === 'MongooseError' ||
      errObj?.name === 'MongoNetworkError' ||
      errObj?.message?.includes('buffering timed out')
    ) {
      console.warn('[AI Studio] Database offline — returning fallback response');
      if (req.method === 'GET') {
        res.json(req.path.endsWith('s') || req.path.endsWith('s/') ? [] : {});
        return;
      }
      res.status(503).json({ error: 'Service temporarily unavailable (database offline)' });
      return;
    }
    console.error('[Server Error]', err);
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message });
  });

  if (isUnified && !isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(ROOT_DIR, 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (isProduction) {
    const clientDistDir = path.resolve(ROOT_DIR, 'client/dist');
    const rootDistDir = path.resolve(ROOT_DIR, 'dist');
    const distDir = fs.existsSync(path.join(clientDistDir, 'index.html')) ? clientDistDir : rootDistDir;
    if (fs.existsSync(path.join(distDir, 'index.html'))) {
      app.use(
        express.static(distDir, {
          maxAge: '7d',
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('index.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        }),
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      console.warn('[Server] Built dist/index.html not found. Run "npm run build" first.');
    }
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'iJobConnect Backend API',
        ok: true,
        message: 'Backend is running. Start the frontend server inside client/ (http://localhost:3000).',
      });
    });
  }

  app.listen(port, '0.0.0.0', () => {
    const publicUrl = process.env.RENDER_EXTERNAL_URL?.trim() || `http://localhost:${port}`;
    console.log(
      `iJobConnect ${isUnified ? 'full-stack' : 'backend'} server running on ${publicUrl} (port ${port})`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
