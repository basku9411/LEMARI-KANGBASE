import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cloudinaryDelete from './api/cloudinary-delete.js';
import cloudinarySignature from './api/cloudinary-signature.js';
import fileUrl from './api/file-url.js';
import memberStatus from './api/member-status.js';
import paymentProofUrl from './api/payment-proof-url.js';
import driveAuth from './api/drive-auth.js';
import driveCallback from './api/drive-callback.js';
import driveUpload from './api/drive-upload.js';
import driveFile from './api/drive-file.js';
import driveMigrate from './api/drive-migrate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use('/api/drive-upload', express.json({ limit: '10mb' }));
app.use(express.json());

app.all('/api/cloudinary-delete', cloudinaryDelete);
app.all('/api/cloudinary-signature', cloudinarySignature);
app.all('/api/file-url', fileUrl);
app.all('/api/member-status', memberStatus);
app.all('/api/payment-proof-url', paymentProofUrl);

app.all('/api/drive-auth', driveAuth);
app.get('/api/drive-callback', driveCallback);
app.get('/api/drive-callback/', driveCallback);
app.all('/api/drive-upload', driveUpload);
app.all('/api/drive-file', driveFile);
app.all('/api/drive-migrate', driveMigrate);

if (process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(__dirname, 'dist');
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
