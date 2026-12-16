import { requireUser, sendError } from '../lib/server.js';
import { compressLosslessIfSmaller } from '../lib/compression.js';
import {
  createDriveResumableSession,
  ensureAmanAjaDriveFolder,
  getDriveAccessToken,
  uploadBufferToDrive,
} from '../lib/googleDrive.js';

const MAX_FILE_BYTES = 100 * 1024 * 1024;
const MAX_DIRECT_SERVER_BYTES = 4 * 1024 * 1024;
const ALLOWED_CATEGORIES = new Set(['all', 'photo', 'video', 'document', 'identity', 'link', 'note']);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  try {
    const { uid, db, admin } = await requireUser(req, { requireCloudinary: false });
    const body = req.body || {};
    const action = body.action || 'upload';

    const { accessToken, connection } = await getDriveAccessToken(db, admin, uid, req);
    const driveFolderId = await ensureAmanAjaDriveFolder(
      db,
      admin,
      uid,
      accessToken,
      connection?.driveFolderId || null
    );

    if (action === 'session') {
      const name = String(body.name || '').trim();
      const mimeType = String(body.mimeType || 'application/octet-stream').trim();
      const size = Number(body.size || 0);
      if (!name) return res.status(400).json({ error: 'Nama file wajib diisi.' });
      if (!Number.isFinite(size) || size <= 0 || size > MAX_FILE_BYTES) {
        return res.status(400).json({ error: 'Ukuran file harus antara 1 byte dan 100 MB.' });
      }

      const origin = String(req.headers.origin || '').trim() || undefined;
      const uploadUrl = await createDriveResumableSession(accessToken, {
        name,
        mimeType,
        parentFolderId: driveFolderId,
        origin,
        size,
        appProperties: {
          amanAjaOwnerUid: uid,
          amanAjaOriginalName: name.slice(0, 100),
        },
      });

      return res.status(200).json({ uploadUrl, driveFolderId });
    }

    if (action === 'complete') {
      const driveFileId = String(body.driveFileId || '').trim();
      const name = String(body.name || '').trim();
      const mimeType = String(body.mimeType || 'application/octet-stream').trim();
      const category = ALLOWED_CATEGORIES.has(body.category) ? body.category : 'document';
      const folderId = body.folderId ? String(body.folderId) : null;
      const originalSize = Number(body.originalSize || body.size || 0);
      const storedSize = Number(body.storedSize || originalSize);
      const compression = ['none', 'gzip', 'br'].includes(body.compression) ? body.compression : 'none';
      const sha256 = typeof body.sha256 === 'string' && /^[0-9a-f]{64}$/i.test(body.sha256) ? body.sha256.toLowerCase() : null;

      if (!driveFileId || !name) {
        return res.status(400).json({ error: 'Metadata file Google Drive tidak lengkap.' });
      }

      const checkRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?fields=id,name,size,md5Checksum,appProperties`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!checkRes.ok) {
        return res.status(400).json({ error: 'File tidak ditemukan di Google Drive anggota.' });
      }
      const driveMeta = await checkRes.json().catch(() => ({}));
      if (driveMeta.appProperties?.amanAjaOwnerUid && driveMeta.appProperties.amanAjaOwnerUid !== uid) {
        return res.status(403).json({ error: 'Kepemilikan file Google Drive tidak sesuai akun.' });
      }

      if (folderId) {
        const folderSnap = await db.doc(`users/${uid}/folders/${folderId}`).get();
        if (!folderSnap.exists) {
          return res.status(400).json({ error: 'Folder tujuan tidak ditemukan.' });
        }
      }

      const bytesSaved = Math.max(0, originalSize - storedSize);
      const itemData = {
        name,
        category,
        storageProvider: 'google-drive',
        driveFileId,
        driveFolderId,
        mimeType,
        size: originalSize,
        originalSize,
        storedSize,
        compression,
        bytesSaved,
        sha256,
        migrationStatus: 'direct',
        folderId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };
      const ref = await db.collection(`users/${uid}/items`).add(itemData);
      return res.status(200).json({
        ok: true,
        id: ref.id,
        driveFileId,
        compression,
        originalSize,
        storedSize,
        bytesSaved,
        sha256,
      });
    }

    // Default: 'upload' (server-side lossless compression + SHA-256 + upload to member's Drive)
    const name = String(body.name || '').trim();
    const mimeType = String(body.mimeType || 'application/octet-stream').trim();
    const category = ALLOWED_CATEGORIES.has(body.category) ? body.category : 'document';
    const folderId = body.folderId ? String(body.folderId) : null;
    const dataBase64 = typeof body.dataBase64 === 'string' ? body.dataBase64 : '';

    if (!name || !dataBase64) {
      return res.status(400).json({ error: 'Data file tidak lengkap.' });
    }

    const rawBuffer = Buffer.from(dataBase64, 'base64');
    if (rawBuffer.length === 0 || rawBuffer.length > MAX_DIRECT_SERVER_BYTES) {
      return res.status(400).json({ error: 'Ukuran upload langsung ke server dibatasi maksimal 4 MB.' });
    }

    const {
      buffer: uploadBuffer,
      compression,
      originalSize,
      storedSize,
      bytesSaved,
      sha256,
    } = compressLosslessIfSmaller(rawBuffer);

    const driveName = compression === 'gzip'
      ? `${name}.gz`
      : compression === 'br'
        ? `${name}.br`
        : name;
    const driveMime = compression === 'gzip'
      ? 'application/gzip'
      : compression === 'br'
        ? 'application/octet-stream'
        : mimeType;

    const uploaded = await uploadBufferToDrive(accessToken, {
      name: driveName,
      mimeType: driveMime,
      buffer: uploadBuffer,
      parentFolderId: driveFolderId,
      appProperties: {
        amanAjaOwnerUid: uid,
        amanAjaSha256: sha256,
        amanAjaCompression: compression,
      },
    });

    const ref = await db.collection(`users/${uid}/items`).add({
      name,
      category,
      storageProvider: 'google-drive',
      driveFileId: uploaded.id,
      driveFolderId,
      mimeType,
      size: originalSize,
      originalSize,
      storedSize,
      compression,
      bytesSaved,
      sha256,
      migrationStatus: 'direct',
      folderId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    res.status(200).json({
      ok: true,
      id: ref.id,
      driveFileId: uploaded.id,
      compression,
      originalSize,
      storedSize,
      bytesSaved,
      sha256,
    });
  } catch (e) {
    sendError(res, e);
  }
}
