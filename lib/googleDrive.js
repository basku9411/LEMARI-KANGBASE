import crypto from 'node:crypto';
import { decryptSecretForUser, encryptSecretForUser, md5Hex } from './crypto.js';

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
];

export function resolveDriveRedirectUri(req) {
  const explicitRedirect = String(process.env.GOOGLE_REDIRECT_URI || '').trim().replace(/\/+$/, '');
  if (explicitRedirect) {
    return explicitRedirect;
  }

  const rawAppUrl = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (rawAppUrl) {
    const normalizedAppUrl = /^https?:\/\//i.test(rawAppUrl) ? rawAppUrl : `https://${rawAppUrl}`;
    return `${normalizedAppUrl}/api/drive-oauth-callback`;
  }

  if (req) {
    const proto = String(req.headers['x-forwarded-proto'] || 'http').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (host) {
      return `${proto}://${host}/api/drive-oauth-callback`;
    }
  }

  const prodVercelHost = String(process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (prodVercelHost) {
    return `https://${prodVercelHost}/api/drive-oauth-callback`;
  }

  const previewVercelHost = String(process.env.VERCEL_URL || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
  if (previewVercelHost) {
    return `https://${previewVercelHost}/api/drive-oauth-callback`;
  }

  return 'http://localhost:3000/api/drive-oauth-callback';
}

export function getGoogleOAuthConfig(req) {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    throw Object.assign(
      new Error('GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET belum diatur di server.'),
      { status: 500 }
    );
  }

  const redirectUri = resolveDriveRedirectUri(req);
  return { clientId, clientSecret, redirectUri };
}

export function getMissingDriveEnvVars() {
  const missing = [];
  if (!String(process.env.GOOGLE_CLIENT_ID || '').trim()) missing.push('GOOGLE_CLIENT_ID');
  if (!String(process.env.GOOGLE_CLIENT_SECRET || '').trim()) missing.push('GOOGLE_CLIENT_SECRET');
  const encKey = String(process.env.DRIVE_TOKEN_ENCRYPTION_KEY || '').trim();
  if (!encKey || encKey.length < 16) missing.push('DRIVE_TOKEN_ENCRYPTION_KEY');
  return missing;
}

export function isDriveOAuthConfigured() {
  return getMissingDriveEnvVars().length === 0;
}

export function drivePrivateDocRef(db, uid) {
  return db.doc(`users/${uid}/private/googleDrive`);
}

export async function getStoredDriveConnection(db, uid) {
  const snap = await drivePrivateDocRef(db, uid).get();
  if (!snap.exists) return null;
  return snap.data();
}

export async function saveDriveConnection(db, admin, uid, { refreshToken, email, scope, driveFolderId }) {
  const encryptedRefreshToken = encryptSecretForUser(refreshToken, uid);
  const now = admin.firestore.FieldValue.serverTimestamp();
  const docData = {
    encryptedRefreshToken,
    email: email || '',
    scope: scope || GOOGLE_DRIVE_SCOPES.join(' '),
    needsReconnect: false,
    reconnectReason: admin.firestore.FieldValue.delete(),
    connectedAt: now,
    updatedAt: now,
  };
  if (driveFolderId) {
    docData.driveFolderId = driveFolderId;
  }
  await drivePrivateDocRef(db, uid).set(docData, { merge: true });
}

export async function getDriveAccessToken(db, admin, uid, req) {
  const conn = await getStoredDriveConnection(db, uid);
  if (!conn?.encryptedRefreshToken) {
    throw Object.assign(
      new Error('Google Drive belum terhubung untuk akun ini.'),
      { status: 400 }
    );
  }

  const refreshToken = decryptSecretForUser(conn.encryptedRefreshToken, uid);
  const { clientId, clientSecret } = getGoogleOAuthConfig(req);

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    const errMsg = tokenData.error_description || tokenData.error || 'Token Google Drive kedaluwarsa atau dicabut.';
    if (tokenData.error === 'invalid_grant' || tokenRes.status === 400 || tokenRes.status === 401) {
      await drivePrivateDocRef(db, uid).set({
        needsReconnect: true,
        reconnectReason: errMsg,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true }).catch(() => {});
    }
    throw Object.assign(
      new Error(`Akses Google Drive dicabut atau kedaluwarsa (${errMsg}). Silakan hubungkan kembali Google Drive Anda.`),
      { status: 401 }
    );
  }

  if (conn.needsReconnect || (tokenData.refresh_token && tokenData.refresh_token !== refreshToken)) {
    const updatePayload = {
      needsReconnect: false,
      reconnectReason: admin.firestore.FieldValue.delete(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (tokenData.refresh_token && tokenData.refresh_token !== refreshToken) {
      updatePayload.encryptedRefreshToken = encryptSecretForUser(tokenData.refresh_token, uid);
    }
    await drivePrivateDocRef(db, uid).set(updatePayload, { merge: true });
  }

  return { accessToken: tokenData.access_token, connection: conn };
}

export async function ensureAmanAjaDriveFolder(db, admin, uid, accessToken, cachedFolderId = null) {
  if (cachedFolderId) {
    const checkRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(cachedFolderId)}?fields=id,trashed`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (checkRes.ok) {
      const checkData = await checkRes.json().catch(() => null);
      if (checkData?.id && !checkData.trashed) {
        return checkData.id;
      }
    }
  }

  const q = encodeURIComponent("name = 'AMAN AJA' and mimeType = 'application/vnd.google-apps.folder' and trashed = false");
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (listRes.ok) {
    const listData = await listRes.json().catch(() => ({}));
    const existing = listData.files?.[0]?.id;
    if (existing) {
      await drivePrivateDocRef(db, uid).set({
        driveFolderId: existing,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
      return existing;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'AMAN AJA',
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });

  const created = await createRes.json().catch(() => ({}));
  if (!createRes.ok || !created.id) {
    throw Object.assign(
      new Error(created.error?.message || 'Gagal membuat folder AMAN AJA di Google Drive.'),
      { status: 502 }
    );
  }

  await drivePrivateDocRef(db, uid).set({
    driveFolderId: created.id,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });

  return created.id;
}

export async function uploadBufferToDrive(accessToken, {
  name,
  mimeType,
  buffer,
  parentFolderId,
  appProperties = {},
}) {
  const metadata = {
    name,
    parents: parentFolderId ? [parentFolderId] : undefined,
    appProperties,
  };

  let uploaded;
  if (buffer.length <= 4 * 1024 * 1024) {
    const boundary = `aman_aja_${crypto.randomBytes(12).toString('hex')}`;
    const metaPart = Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${mimeType || 'application/octet-stream'}\r\n\r\n`,
      'utf8'
    );
    const tailPart = Buffer.from(`\r\n--${boundary}--`, 'utf8');
    const multipartBody = Buffer.concat([metaPart, buffer, tailPart]);

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,md5Checksum,mimeType',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
          'Content-Length': String(multipartBody.length),
        },
        body: multipartBody,
      }
    );
    uploaded = await res.json().catch(() => ({}));
    if (!res.ok || !uploaded.id) {
      throw Object.assign(
        new Error(uploaded.error?.message || `Google Drive gagal menerima upload (HTTP ${res.status}).`),
        { status: 502 }
      );
    }
  } else {
    const initRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,md5Checksum,mimeType',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': mimeType || 'application/octet-stream',
          'X-Upload-Content-Length': String(buffer.length),
        },
        body: JSON.stringify(metadata),
      }
    );
    const uploadUrl = initRes.headers.get('location');
    if (!initRes.ok || !uploadUrl) {
      const errData = await initRes.json().catch(() => ({}));
      throw Object.assign(
        new Error(errData.error?.message || 'Gagal memulai sesi upload Google Drive.'),
        { status: 502 }
      );
    }

    const putRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType || 'application/octet-stream',
        'Content-Length': String(buffer.length),
      },
      body: buffer,
    });
    uploaded = await putRes.json().catch(() => ({}));
    if (!putRes.ok || !uploaded.id) {
      throw Object.assign(
        new Error(uploaded.error?.message || `Upload resumable Google Drive gagal (HTTP ${putRes.status}).`),
        { status: 502 }
      );
    }
  }

  const expectedMd5 = md5Hex(buffer);
  if (uploaded.md5Checksum && uploaded.md5Checksum !== expectedMd5) {
    throw Object.assign(
      new Error('Verifikasi checksum MD5 Google Drive gagal setelah upload.'),
      { status: 502 }
    );
  }

  return uploaded;
}

export async function createDriveResumableSession(accessToken, {
  name,
  mimeType,
  parentFolderId,
  origin,
  size,
  appProperties = {},
}) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType || 'application/octet-stream',
  };
  if (size) {
    headers['X-Upload-Content-Length'] = String(size);
  }
  if (origin) {
    headers.Origin = origin;
  }

  const initRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,md5Checksum,mimeType',
    {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name,
        parents: parentFolderId ? [parentFolderId] : undefined,
        appProperties,
      }),
    }
  );

  const uploadUrl = initRes.headers.get('location');
  if (!initRes.ok || !uploadUrl) {
    const errData = await initRes.json().catch(() => ({}));
    throw Object.assign(
      new Error(errData.error?.message || 'Gagal membuat sesi upload Google Drive.'),
      { status: 502 }
    );
  }

  return uploadUrl;
}

export async function downloadDriveFileBuffer(accessToken, driveFileId) {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(driveFileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw Object.assign(
      new Error(`Gagal mengunduh file dari Google Drive (HTTP ${res.status}): ${errText.slice(0, 120)}`),
      { status: res.status === 404 ? 404 : 502 }
    );
  }
  const ab = await res.arrayBuffer();
  return Buffer.from(ab);
}
