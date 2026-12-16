import { requireUser, sendError, services } from '../lib/server.js';
import { signDownloadTicket } from '../lib/crypto.js';
import { getStoredDriveConnection } from '../lib/googleDrive.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  try {
    const { uid, db } = await requireUser(req, { requireCloudinary: false });
    const { itemId, mode = 'preview' } = req.body || {};
    if (!itemId) return res.status(400).json({ error: 'ID file tidak ada.' });

    const snap = await db.doc(`users/${uid}/items/${itemId}`).get();
    if (!snap.exists) return res.status(404).json({ error: 'File tidak ditemukan.' });

    const item = snap.data();

    if (item.driveFileId) {
      const driveConn = await getStoredDriveConnection(db, uid);
      if (driveConn?.encryptedRefreshToken) {
        const ticket = signDownloadTicket({
          uid,
          itemId,
          mode: mode === 'download' ? 'download' : 'preview',
          exp: Date.now() + 300 * 1000,
        });
        return res.status(200).json({
          url: `/api/drive-file?ticket=${encodeURIComponent(ticket)}`,
          expiresIn: 300,
          mode,
          provider: 'google-drive',
          sha256: item.sha256 || null,
          compression: item.compression || 'none',
        });
      }
      if (!item.publicId) {
        return res.status(400).json({ error: 'Google Drive belum terhubung untuk membuka file ini.' });
      }
    }

    if (!item.publicId) {
      return res.status(404).json({ error: 'File ini belum memakai penyimpanan Google Drive maupun Cloudinary.' });
    }

    const { cloudinary } = services({ requireCloudinary: true });
    const resourceType = item.resourceType || 'image';
    const format = item.format || undefined;
    const expiresAt = Math.floor(Date.now() / 1000) + 300;
    let url;
    if (mode === 'download') {
      url = cloudinary.utils.private_download_url(item.publicId, format || 'jpg', {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt,
      });
    } else {
      url = cloudinary.url(item.publicId, {
        resource_type: resourceType,
        type: 'authenticated',
        secure: true,
        sign_url: true,
        version: item.version || undefined,
        format,
      });
    }
    res.status(200).json({ url, expiresIn: 300, mode, provider: 'cloudinary' });
  } catch (e) {
    sendError(res, e);
  }
}
