import { requireUser, sendError } from '../lib/server.js';
import {
  drivePrivateDocRef,
  getMissingDriveEnvVars,
  getStoredDriveConnection,
  isDriveOAuthConfigured,
  resolveDriveRedirectUri,
} from '../lib/googleDrive.js';

async function computeMemberDriveStats(db, uid) {
  const snap = await db.collection(`users/${uid}/items`).get();
  let totalFiles = 0;
  let cloudinaryTotal = 0;
  let migrated = 0;
  let pending = 0;
  let failed = 0;
  let directDrive = 0;
  let totalBytesSaved = 0;

  for (const doc of snap.docs) {
    const item = doc.data();
    const isFileItem = Boolean(item.publicId || item.driveFileId);
    if (!isFileItem) continue;
    totalFiles++;

    if (item.bytesSaved && Number(item.bytesSaved) > 0) {
      totalBytesSaved += Number(item.bytesSaved);
    }

    if (item.publicId) {
      cloudinaryTotal++;
      if (item.driveFileId) {
        migrated++;
      } else if (item.migrationStatus === 'failed') {
        failed++;
      } else {
        pending++;
      }
    } else if (item.driveFileId) {
      directDrive++;
    }
  }

  return {
    totalFiles,
    cloudinaryTotal,
    migrated,
    pending,
    failed,
    directDrive,
    totalBytesSaved,
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }
  try {
    const { uid, db } = await requireUser(req, { requireCloudinary: false });
    const missingEnvVars = getMissingDriveEnvVars();
    const oauthCallbackUrl = resolveDriveRedirectUri(req);

    if (req.method === 'POST' && req.body?.action === 'disconnect') {
      await drivePrivateDocRef(db, uid).delete();
      const stats = await computeMemberDriveStats(db, uid);
      return res.status(200).json({
        ok: true,
        configured: isDriveOAuthConfigured(),
        missingEnvVars,
        oauthCallbackUrl,
        connected: false,
        needsReconnect: false,
        reconnectReason: null,
        email: null,
        connectedAt: null,
        driveFolderId: null,
        stats,
      });
    }

    const conn = await getStoredDriveConnection(db, uid);
    const stats = await computeMemberDriveStats(db, uid);
    const connectedAt = conn?.connectedAt?.toDate ? conn.connectedAt.toDate().toISOString() : null;

    res.status(200).json({
      configured: isDriveOAuthConfigured(),
      missingEnvVars,
      oauthCallbackUrl,
      connected: Boolean(conn?.encryptedRefreshToken),
      needsReconnect: Boolean(conn?.needsReconnect),
      reconnectReason: conn?.reconnectReason || null,
      email: conn?.email || null,
      connectedAt,
      driveFolderId: conn?.driveFolderId || null,
      stats,
    });
  } catch (e) {
    sendError(res, e);
  }
}
