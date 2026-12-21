import { requireUser, sendError } from '../lib/server.js';
import { compressLosslessIfSmaller } from '../lib/compression.js';
import {
  ensureAmanAjaDriveFolder,
  getDriveAccessToken,
  uploadBufferToDrive,
} from '../lib/googleDrive.js';

async function downloadCloudinaryAsset(cloudinary, item) {
  const resourceType = item.resourceType || 'image';
  const format = item.format || '';
  const expiresAt = Math.floor(Date.now() / 1000) + 300;

  const candidateUrls = [];
  if (format) {
    candidateUrls.push(
      cloudinary.utils.private_download_url(item.publicId, format, {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt,
      })
    );
  }
  candidateUrls.push(
    cloudinary.url(item.publicId, {
      resource_type: resourceType,
      type: 'authenticated',
      secure: true,
      sign_url: true,
      version: item.version || undefined,
      format: format || undefined,
    })
  );
  if (!format) {
    candidateUrls.push(
      cloudinary.utils.private_download_url(item.publicId, 'jpg', {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt,
      })
    );
  }

  let lastStatus = 0;
  for (const url of candidateUrls) {
    const res = await fetch(url);
    if (res.ok) {
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
    lastStatus = res.status;
  }

  throw Object.assign(
    new Error(`Gagal mengunduh file cadangan dari Cloudinary (HTTP ${lastStatus || 502}).`),
    { status: 502 }
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  try {
    const { uid, db, admin, cloudinary } = await requireUser(req, { requireCloudinary: true });
    const body = req.body || {};
    const action = body.action || 'list';

    if (action === 'list') {
      const snap = await db.collection(`users/${uid}/items`).orderBy('createdAt', 'desc').get();
      const items = [];
      let totalCloudinary = 0;
      let migrated = 0;
      let pending = 0;
      let failed = 0;
      let bytesSaved = 0;

      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        if (d.bytesSaved && Number(d.bytesSaved) > 0) {
          bytesSaved += Number(d.bytesSaved);
        }
        if (!d.publicId) continue;
        totalCloudinary++;

        const status = d.driveFileId
          ? 'migrated'
          : d.migrationStatus === 'failed'
            ? 'failed'
            : 'pending';

        if (status === 'migrated') migrated++;
        else if (status === 'failed') failed++;
        else pending++;

        items.push({
          id: docSnap.id,
          name: d.name || 'File tanpa nama',
          category: d.category || 'document',
          mimeType: d.mimeType || '',
          size: d.size || 0,
          originalSize: d.originalSize || d.size || 0,
          storedSize: d.storedSize || d.size || 0,
          compression: d.compression || 'none',
          bytesSaved: d.bytesSaved || 0,
          sha256: d.sha256 || null,
          driveFileId: d.driveFileId || null,
          migrationStatus: status,
          migrationError: d.migrationError || '',
        });
      }

      return res.status(200).json({
        stats: { totalCloudinary, migrated, pending, failed, bytesSaved },
        items,
      });
    }

    if (action === 'migrate-one') {
      const itemId = String(body.itemId || '').trim();
      if (!itemId) return res.status(400).json({ error: 'ID file migrasi tidak diberikan.' });

      const itemRef = db.doc(`users/${uid}/items/${itemId}`);
      const itemSnap = await itemRef.get();
      if (!itemSnap.exists) return res.status(404).json({ error: 'File tidak ditemukan.' });

      const item = itemSnap.data();
      if (!item.publicId) {
        return res.status(400).json({ error: 'File ini tidak berasal dari Cloudinary.' });
      }
      if (item.driveFileId && !body.force) {
        return res.status(200).json({
          ok: true,
          alreadyMigrated: true,
          itemId,
          driveFileId: item.driveFileId,
          sha256: item.sha256 || null,
          compression: item.compression || 'none',
          originalSize: item.originalSize || item.size || 0,
          storedSize: item.storedSize || item.size || 0,
          bytesSaved: item.bytesSaved || 0,
        });
      }

      const { accessToken, connection } = await getDriveAccessToken(db, admin, uid, req);
      const driveFolderId = await ensureAmanAjaDriveFolder(
        db,
        admin,
        uid,
        accessToken,
        connection?.driveFolderId || null
      );

      await itemRef.set({
        migrationStatus: 'migrating',
        migrationError: admin.firestore.FieldValue.delete(),
      }, { merge: true });

      try {
        const originalBuffer = await downloadCloudinaryAsset(cloudinary, item);
        const {
          buffer: uploadBuffer,
          compression,
          originalSize,
          storedSize,
          bytesSaved,
          sha256,
        } = compressLosslessIfSmaller(originalBuffer);

        const baseName = item.name || `file-${itemId}`;
        const driveName = compression === 'gzip'
          ? `${baseName}.gz`
          : compression === 'br'
            ? `${baseName}.br`
            : baseName;
        const driveMime = compression === 'gzip'
          ? 'application/gzip'
          : compression === 'br'
            ? 'application/octet-stream'
            : (item.mimeType || 'application/octet-stream');

        const uploaded = await uploadBufferToDrive(accessToken, {
          name: driveName,
          mimeType: driveMime,
          buffer: uploadBuffer,
          parentFolderId: driveFolderId,
          appProperties: {
            amanAjaOwnerUid: uid,
            amanAjaSha256: sha256,
            amanAjaCompression: compression,
            amanAjaMigratedFrom: 'cloudinary',
          },
        });

        // Keep ALL Cloudinary fields (publicId, resourceType, format, version) intact as backup!
        await itemRef.set({
          storageProvider: 'google-drive',
          backupProvider: 'cloudinary',
          driveFileId: uploaded.id,
          driveFolderId,
          sha256,
          originalSize,
          storedSize,
          compression,
          bytesSaved,
          migrationStatus: 'migrated',
          migratedAt: admin.firestore.FieldValue.serverTimestamp(),
          migrationError: admin.firestore.FieldValue.delete(),
        }, { merge: true });

        return res.status(200).json({
          ok: true,
          itemId,
          name: baseName,
          driveFileId: uploaded.id,
          sha256,
          compression,
          originalSize,
          storedSize,
          bytesSaved,
          backupPreserved: true,
        });
      } catch (err) {
        await itemRef.set({
          migrationStatus: 'failed',
          migrationError: err?.message || 'Gagal bermigrasi ke Google Drive.',
        }, { merge: true });
        throw err;
      }
    }

    return res.status(400).json({ error: 'Perintah migrasi tidak dikenal.' });
  } catch (e) {
    sendError(res, e);
  }
}
