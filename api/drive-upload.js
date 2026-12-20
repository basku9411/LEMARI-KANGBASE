import admin from 'firebase-admin';
import {
  createDriveResumableSession,
  getDriveFileMetadata,
  getMemberDriveAccess,
  requireAuthUser,
  sendDriveError,
  sha256Hex,
  uploadBufferResumableToDrive,
} from '../lib/drive.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }
  try {
    const { uid, db } = await requireAuthUser(req);
    const body = req.body || {};
    const action = String(body.action || 'session');
    const { accessToken, rootFolderId } = await getMemberDriveAccess(db, uid);

    if (action === 'session') {
      const name = String(body.name || '').trim();
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const compression = body.compression === 'gzip' ? 'gzip' : 'none';
      const storedSize = Number(body.storedSize);
      const originalSha256 = String(body.originalSha256 || '');

      if (!name || !Number.isFinite(storedSize) || storedSize < 0) {
        return res.status(400).json({ error: 'Metadata file upload tidak valid.' });
      }
      if (storedSize > 100 * 1024 * 1024) {
        return res.status(400).json({ error: 'Ukuran file melebihi batas 100 MB.' });
      }

      const driveFileName = compression === 'gzip' ? `${name}.amanz` : name;
      const driveMimeType = compression === 'gzip' ? 'application/gzip' : mimeType;

      const uploadUrl = await createDriveResumableSession({
        accessToken,
        contentLength: storedSize,
        contentType: driveMimeType,
        originHeader: req.headers.origin || undefined,
        metadata: {
          name: driveFileName,
          mimeType: driveMimeType,
          parents: [rootFolderId],
          appProperties: {
            amanAjaUid: uid,
            compression,
            originalMimeType: mimeType.slice(0, 120),
            originalSha256: originalSha256.slice(0, 64),
          },
        },
      });

      return res.status(200).json({ uploadUrl, driveFolderId: rootFolderId });
    }

    if (action === 'proxy') {
      const name = String(body.name || '').trim();
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const compression = body.compression === 'gzip' ? 'gzip' : 'none';
      const originalSize = Number(body.originalSize);
      const storedSize = Number(body.storedSize);
      const originalSha256 = String(body.originalSha256 || '');
      const storedSha256 = String(body.storedSha256 || '');
      const contentBase64 = String(body.contentBase64 || '');

      if (!name || !contentBase64) {
        return res.status(400).json({ error: 'Payload upload proxy tidak lengkap.' });
      }
      const buffer = Buffer.from(contentBase64, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        return res.status(413).json({ error: 'Ukuran upload proxy melebihi batas.' });
      }
      if (storedSha256 && sha256Hex(buffer) !== storedSha256) {
        return res.status(400).json({ error: 'Checksum file tidak cocok saat diterima server.' });
      }

      const driveFileName = compression === 'gzip' ? `${name}.amanz` : name;
      const driveMimeType = compression === 'gzip' ? 'application/gzip' : mimeType;

      const driveFile = await uploadBufferResumableToDrive({
        accessToken,
        buffer,
        contentType: driveMimeType,
        metadata: {
          name: driveFileName,
          mimeType: driveMimeType,
          parents: [rootFolderId],
          appProperties: {
            amanAjaUid: uid,
            compression,
            originalMimeType: mimeType.slice(0, 120),
            originalSha256: originalSha256.slice(0, 64),
          },
        },
      });

      return res.status(200).json({
        driveFile,
        driveFolderId: rootFolderId,
        originalSize: Number.isFinite(originalSize) ? originalSize : buffer.length,
        storedSize: Number.isFinite(storedSize) ? storedSize : buffer.length,
      });
    }

    if (action === 'complete') {
      const driveFileId = String(body.driveFileId || '').trim();
      const name = String(body.name || '').trim();
      const category = String(body.category || 'document');
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const folderId = body.folderId ? String(body.folderId) : null;
      const compression = body.compression === 'gzip' ? 'gzip' : 'none';
      const originalSize = Number(body.originalSize);
      const storedSize = Number(body.storedSize);
      const originalSha256 = String(body.originalSha256 || '');
      const storedSha256 = String(body.storedSha256 || '');

      if (!driveFileId || !name) {
        return res.status(400).json({ error: 'ID file Drive atau nama file tidak valid.' });
      }

      const meta = await getDriveFileMetadata(accessToken, driveFileId);
      if (meta.trashed) {
        return res.status(400).json({ error: 'File di Google Drive berada di tempat sampah.' });
      }
      if (meta.appProperties?.amanAjaUid && meta.appProperties.amanAjaUid !== uid) {
        return res.status(403).json({ error: 'Kepemilikan file Drive tidak cocok.' });
      }
      if (Number.isFinite(storedSize) && Number(meta.size) !== storedSize) {
        return res.status(400).json({
          error: `Verifikasi ukuran file gagal (Drive: ${meta.size} B, diharapkan: ${storedSize} B).`,
        });
      }
      if (storedSha256 && meta.sha256Checksum && meta.sha256Checksum !== storedSha256) {
        return res.status(400).json({ error: 'Verifikasi checksum SHA-256 Google Drive gagal.' });
      }

      const itemRef = await db.collection(`users/${uid}/items`).add({
        name,
        category,
        storageProvider: 'gdrive',
        driveFileId: meta.id,
        driveFolderId: rootFolderId,
        mimeType,
        size: Number.isFinite(originalSize) ? originalSize : Number(meta.size),
        originalSize: Number.isFinite(originalSize) ? originalSize : Number(meta.size),
        storedSize: Number(meta.size),
        compression,
        originalSha256: originalSha256 || null,
        storedSha256: meta.sha256Checksum || storedSha256 || null,
        folderId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return res.status(200).json({
        itemId: itemRef.id,
        driveFileId: meta.id,
        verified: true,
      });
    }

    return res.status(400).json({ error: 'Aksi upload Google Drive tidak dikenal.' });
  } catch (error) {
    sendDriveError(res, error);
  }
}
