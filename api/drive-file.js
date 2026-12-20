import {
  decompressLosslessAndVerify,
  getMemberDriveAccess,
  mapDriveApiError,
  requireAuthUser,
  sendDriveError,
  sha256Hex,
} from '../lib/drive.js';

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';

function buildContentDisposition(filename, inline = false) {
  const safeAscii = String(filename || 'file').replace(/["\\/\r\n]/g, '_');
  const encoded = encodeURIComponent(String(filename || 'file'));
  return `${inline ? 'inline' : 'attachment'}; filename="${safeAscii}"; filename*=UTF-8''${encoded}`;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }
  try {
    const { uid, db } = await requireAuthUser(req);
    const body = req.body || {};
    const itemId = String(body.itemId || '').trim();
    const action = String(body.action || body.mode || 'download');

    if (!itemId) {
      return res.status(400).json({ error: 'ID file tidak ada.' });
    }

    const snap = await db.doc(`users/${uid}/items/${itemId}`).get();
    if (!snap.exists) {
      return res.status(404).json({ error: 'File tidak ditemukan.' });
    }
    const item = snap.data();

    if (action === 'delete') {
      if (!item.driveFileId) {
        return res.status(200).json({ ok: true, skipped: true });
      }
      const { accessToken } = await getMemberDriveAccess(db, uid);
      const delRes = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(item.driveFileId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!delRes.ok && delRes.status !== 404) {
        const errPayload = await delRes.json().catch(() => ({}));
        throw mapDriveApiError(delRes.status, errPayload, 'Gagal menghapus file dari Google Drive.');
      }
      return res.status(200).json({ ok: true });
    }

    if (!item.driveFileId || item.storageProvider !== 'gdrive') {
      return res.status(404).json({ error: 'File ini tidak tersimpan di Google Drive.' });
    }

    const { accessToken } = await getMemberDriveAccess(db, uid);
    const mediaRes = await fetch(
      `${DRIVE_FILES_URL}/${encodeURIComponent(item.driveFileId)}?alt=media`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!mediaRes.ok) {
      const errPayload = await mediaRes.json().catch(() => ({}));
      throw mapDriveApiError(mediaRes.status, errPayload, 'Gagal mengunduh file dari Google Drive.');
    }

    const rawBuffer = Buffer.from(await mediaRes.arrayBuffer());
    let outputBuffer = rawBuffer;

    if (item.compression === 'gzip') {
      outputBuffer = decompressLosslessAndVerify(rawBuffer, item.originalSha256 || '');
    } else if (item.originalSha256) {
      const actualSha = sha256Hex(rawBuffer);
      if (actualSha !== item.originalSha256) {
        throw Object.assign(
          new Error('Verifikasi integritas SHA-256 file gagal saat mengunduh.'),
          { status: 500 }
        );
      }
    }

    const mimeType = item.mimeType || 'application/octet-stream';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', String(outputBuffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader(
      'Content-Disposition',
      buildContentDisposition(item.name || 'file', action === 'preview')
    );
    return res.status(200).send(outputBuffer);
  } catch (error) {
    sendDriveError(res, error);
  }
}
