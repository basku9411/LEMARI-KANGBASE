import { firebaseAdminServices, sendError } from '../lib/server.js';
import { verifyDownloadTicket } from '../lib/crypto.js';
import { decompressAndVerifySha256 } from '../lib/compression.js';
import { downloadDriveFileBuffer, getDriveAccessToken } from '../lib/googleDrive.js';

function safeAsciiFilename(name) {
  return String(name || 'file-aman-aja')
    .replace(/[\r\n"\\]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .slice(0, 180) || 'file-aman-aja';
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  try {
    const ticket = typeof req.query?.ticket === 'string' ? req.query.ticket : '';
    const claims = verifyDownloadTicket(ticket);

    const { admin, db } = firebaseAdminServices();
    const itemSnap = await db.doc(`users/${claims.uid}/items/${claims.itemId}`).get();
    if (!itemSnap.exists) {
      return res.status(404).json({ error: 'File tidak ditemukan.' });
    }

    const item = itemSnap.data();
    if (!item.driveFileId) {
      return res.status(404).json({ error: 'File ini belum tersimpan di Google Drive.' });
    }

    const { accessToken } = await getDriveAccessToken(db, admin, claims.uid, req);
    const driveBuffer = await downloadDriveFileBuffer(accessToken, item.driveFileId);
    const { buffer: outputBuffer, sha256, verified } = decompressAndVerifySha256(
      driveBuffer,
      item.compression || 'none',
      item.sha256 || null
    );

    const dispositionType = claims.mode === 'download' ? 'attachment' : 'inline';
    const rawName = String(item.name || 'file-aman-aja').replace(/[\r\n]/g, ' ').trim() || 'file-aman-aja';
    const asciiName = safeAsciiFilename(rawName);
    const encodedName = encodeURIComponent(rawName);

    res.setHeader('Content-Type', item.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', String(outputBuffer.length));
    res.setHeader(
      'Content-Disposition',
      `${dispositionType}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`
    );
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader('X-Content-Sha256', sha256);
    res.setHeader('X-Sha256-Verified', verified ? 'true' : 'computed');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (process.env.VERCEL && outputBuffer.length > 4.4 * 1024 * 1024) {
      return res.status(413).json({
        error: 'Ukuran file melebihi batas respons fungsi Vercel (4,5 MB). Gunakan server Node.js atau file backup jika tersedia.',
      });
    }

    res.status(200).send(outputBuffer);
  } catch (e) {
    sendError(res, e);
  }
}
