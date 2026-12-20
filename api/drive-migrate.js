import admin from 'firebase-admin';
import { services as cloudinaryServices } from '../lib/server.js';
import {
  compressLosslessIfBeneficial,
  findExistingMigratedDriveFile,
  getDriveFileMetadata,
  getMemberDriveAccess,
  requireAuthUser,
  sendDriveError,
  uploadBufferResumableToDrive,
} from '../lib/drive.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }
  try {
    const { uid, db } = await requireAuthUser(req);
    const body = req.body || {};
    const action = String(body.action || 'migrate-item');

    if (action === 'migrate-item') {
      const itemId = String(body.itemId || '').trim();
      if (!itemId) {
        return res.status(400).json({ error: 'ID file yang akan dimigrasi tidak ada.' });
      }

      const itemRef = db.doc(`users/${uid}/items/${itemId}`);
      const snap = await itemRef.get();
      if (!snap.exists) {
        return res.status(404).json({ error: 'Metadata file tidak ditemukan.' });
      }
      const item = snap.data();

      if (item.storageProvider === 'gdrive' && item.driveFileId && item.migrationStatus === 'verified') {
        return res.status(200).json({
          ok: true,
          alreadyMigrated: true,
          driveFileId: item.driveFileId,
        });
      }

      if (!item.publicId) {
        return res.status(400).json({ error: 'Item ini bukan file Cloudinary.' });
      }

      const { accessToken, rootFolderId } = await getMemberDriveAccess(db, uid);

      try {
        const { cloudinary } = cloudinaryServices();

        const existingDrive = await findExistingMigratedDriveFile(
          accessToken,
          rootFolderId,
          uid,
          itemId
        );
        if (existingDrive?.id) {
          const verifiedMeta = await getDriveFileMetadata(accessToken, existingDrive.id);
          await itemRef.update({
            storageProvider: 'gdrive',
            driveFileId: verifiedMeta.id,
            driveFolderId: rootFolderId,
            originalSize: Number(item.originalSize || item.size || verifiedMeta.size || 0),
            storedSize: Number(verifiedMeta.size || item.size || 0),
            compression: verifiedMeta.appProperties?.compression === 'gzip' ? 'gzip' : 'none',
            originalSha256: verifiedMeta.appProperties?.originalSha256 || item.originalSha256 || null,
            storedSha256: verifiedMeta.sha256Checksum || item.storedSha256 || null,
            migrationStatus: 'verified',
            migrationError: admin.firestore.FieldValue.delete(),
            cloudinaryBackupRetained: true,
            migratedAt: admin.firestore.FieldValue.serverTimestamp(),
          });
          return res.status(200).json({
            ok: true,
            deduplicated: true,
            driveFileId: verifiedMeta.id,
          });
        }

        const downloadUrl = cloudinary.utils.private_download_url(
          item.publicId,
          item.format || 'jpg',
          {
            resource_type: item.resourceType || 'image',
            type: 'authenticated',
            expires_at: Math.floor(Date.now() / 1000) + 300,
          }
        );

        const cloudRes = await fetch(downloadUrl);
        if (!cloudRes.ok) {
          throw Object.assign(
            new Error(`Gagal mengambil file lama dari Cloudinary (HTTP ${cloudRes.status}).`),
            { status: 502 }
          );
        }
        const originalBuffer = Buffer.from(await cloudRes.arrayBuffer());
        const prepared = compressLosslessIfBeneficial(originalBuffer);

        const originalName = item.name || `file-${itemId}`;
        const originalMimeType = item.mimeType || 'application/octet-stream';
        const driveFileName = prepared.compression === 'gzip' ? `${originalName}.amanz` : originalName;
        const driveMimeType = prepared.compression === 'gzip' ? 'application/gzip' : originalMimeType;

        const uploaded = await uploadBufferResumableToDrive({
          accessToken,
          buffer: prepared.buffer,
          contentType: driveMimeType,
          metadata: {
            name: driveFileName,
            mimeType: driveMimeType,
            parents: [rootFolderId],
            appProperties: {
              amanAjaUid: uid,
              amanAjaItemId: itemId,
              compression: prepared.compression,
              originalMimeType: originalMimeType.slice(0, 120),
              originalSha256: prepared.originalSha256,
            },
          },
        });

        const verifiedMeta = await getDriveFileMetadata(accessToken, uploaded.id);
        if (Number(verifiedMeta.size) !== prepared.storedSize) {
          throw Object.assign(
            new Error(
              `Ukuran file setelah upload tidak cocok (Drive: ${verifiedMeta.size}, diharapkan: ${prepared.storedSize}).`
            ),
            { status: 500 }
          );
        }
        if (
          verifiedMeta.sha256Checksum &&
          verifiedMeta.sha256Checksum !== prepared.storedSha256
        ) {
          throw Object.assign(
            new Error('Checksum SHA-256 file di Google Drive tidak cocok.'),
            { status: 500 }
          );
        }

        await itemRef.update({
          storageProvider: 'gdrive',
          driveFileId: verifiedMeta.id,
          driveFolderId: rootFolderId,
          originalSize: prepared.originalSize,
          storedSize: prepared.storedSize,
          compression: prepared.compression,
          originalSha256: prepared.originalSha256,
          storedSha256: verifiedMeta.sha256Checksum || prepared.storedSha256,
          migrationStatus: 'verified',
          migrationError: admin.firestore.FieldValue.delete(),
          cloudinaryBackupRetained: true,
          migratedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        return res.status(200).json({
          ok: true,
          driveFileId: verifiedMeta.id,
          compression: prepared.compression,
          originalSize: prepared.originalSize,
          storedSize: prepared.storedSize,
          originalSha256: prepared.originalSha256,
        });
      } catch (err) {
        await itemRef
          .update({
            migrationStatus: 'failed',
            migrationError: err.message || 'Migrasi file gagal.',
            migrationUpdatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })
          .catch(() => {});
        throw err;
      }
    }

    if (action === 'cleanup-cloudinary') {
      if (body.confirmVerified !== true) {
        return res.status(400).json({ error: 'Konfirmasi eksplisit diperlukan sebelum menghapus cadangan Cloudinary.' });
      }
      const itemsSnap = await db.collection(`users/${uid}/items`).get();
      const cloudItems = itemsSnap.docs.filter((d) => Boolean(d.data().publicId));
      const unverified = cloudItems.filter((d) => {
        const data = d.data();
        return data.storageProvider !== 'gdrive' || !data.driveFileId || data.migrationStatus !== 'verified';
      });
      if (unverified.length > 0) {
        return res.status(400).json({
          error: `Masih ada ${unverified.length} file yang belum terverifikasi di Google Drive. Penghapusan Cloudinary ditolak.`,
        });
      }

      const { cloudinary } = cloudinaryServices();
      let deletedCount = 0;
      for (const docSnap of cloudItems) {
        const d = docSnap.data();
        await cloudinary.uploader.destroy(d.publicId, {
          resource_type: d.resourceType || 'image',
          type: 'authenticated',
          invalidate: true,
        });
        await docSnap.ref.update({
          publicId: admin.firestore.FieldValue.delete(),
          resourceType: admin.firestore.FieldValue.delete(),
          format: admin.firestore.FieldValue.delete(),
          version: admin.firestore.FieldValue.delete(),
          cloudinaryBackupRetained: false,
          cloudinaryCleanedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        deletedCount++;
      }
      return res.status(200).json({ ok: true, deletedCount });
    }

    return res.status(400).json({ error: 'Aksi migrasi tidak dikenal.' });
  } catch (error) {
    sendDriveError(res, error);
  }
}
