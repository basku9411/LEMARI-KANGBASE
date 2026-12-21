import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cloudinaryDeleteHandler from './api/cloudinary-delete.js';
import cloudinarySignatureHandler from './api/cloudinary-signature.js';
import fileUrlHandler from './api/file-url.js';
import memberStatusHandler from './api/member-status.js';
import paymentProofUrlHandler from './api/payment-proof-url.js';
import driveOauthStartHandler from './api/drive-oauth-start.js';
import driveOauthCallbackHandler from './api/drive-oauth-callback.js';
import driveAuthHandler from './api/drive-auth.js';
import driveCallbackHandler from './api/drive-callback.js';
import driveStatusHandler from './api/drive-status.js';
import driveUploadHandler from './api/drive-upload.js';
import driveFileHandler from './api/drive-file.js';
import driveMigrateHandler from './api/drive-migrate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  app.all('/api/cloudinary-delete', cloudinaryDeleteHandler);
  app.all('/api/cloudinary-signature', cloudinarySignatureHandler);
  app.all('/api/file-url', fileUrlHandler);
  app.all('/api/member-status', memberStatusHandler);
  app.all('/api/payment-proof-url', paymentProofUrlHandler);

  app.all('/api/drive-oauth-start', driveOauthStartHandler);
  app.all('/api/drive-oauth-callback', driveOauthCallbackHandler);
  app.all('/api/drive-oauth-callback/', driveOauthCallbackHandler);
  app.all('/api/drive-auth', driveAuthHandler);
  app.all('/api/drive-callback', driveCallbackHandler);
  app.all('/api/drive-callback/', driveCallbackHandler);
  app.all('/api/drive-status', driveStatusHandler);
  app.all('/api/drive-upload', driveUploadHandler);
  app.all('/api/drive-file', driveFileHandler);
  app.all('/api/drive-migrate', driveMigrateHandler);

  if (!isProd) {
    const { createServer: createViteServer, loadEnv } = await import('vite');
    const env = loadEnv('development', __dirname, '');
    for (const [key, value] of Object.entries(env)) {
      if (!(key in process.env) || process.env[key] === '') {
        process.env[key] = value;
      }
    }
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AMAN AJA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
