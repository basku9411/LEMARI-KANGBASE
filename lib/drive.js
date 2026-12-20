import crypto from 'node:crypto';
import zlib from 'node:zlib';
import admin from 'firebase-admin';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const OAUTH_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const OAUTH_REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const DRIVE_ABOUT_URL = 'https://www.googleapis.com/drive/v3/about';
const STATE_COOKIE_NAME = 'aman_drive_oauth_nonce';
const STATE_TTL_MS = 10 * 60 * 1000;

const globalCache = globalThis;
const accessTokenCache = (globalCache.__amanDriveAccessTokens ??= new Map());

let firebaseInitialized = false;

function parseServiceAccountJson(raw) {
  let text = String(raw || '').replace(/^\uFEFF/, '').trim();
  if (!text) {
    throw Object.assign(new Error('FIREBASE_SERVICE_ACCOUNT_JSON belum diatur di server.'), { status: 500 });
  }
  const normalize = (obj) => {
    if (obj && typeof obj === 'object' && typeof obj.private_key === 'string') {
      obj.private_key = obj.private_key.replace(/\\n/g, '\n');
    }
    return obj;
  };
  const tryParse = (candidate) => {
    const parsed = JSON.parse(candidate);
    if (typeof parsed === 'string') return normalize(JSON.parse(parsed));
    if (parsed && typeof parsed === 'object') return normalize(parsed);
    return null;
  };
  try {
    const ok = tryParse(text);
    if (ok) return ok;
  } catch {}
  if ((text.startsWith("'") && text.endsWith("'")) || (text.startsWith('`') && text.endsWith('`'))) {
    text = text.slice(1, -1).trim();
    try {
      const ok = tryParse(text);
      if (ok) return ok;
    } catch {}
  }
  let inString = false;
  let escaped = false;
  let fixed = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        fixed += ch;
        escaped = false;
      } else if (ch === '\\') {
        fixed += ch;
        escaped = true;
      } else if (ch === '"') {
        fixed += ch;
        inString = false;
      } else if (ch === '\n') {
        fixed += '\\n';
      } else if (ch === '\r') {
        fixed += '\\r';
      } else {
        fixed += ch;
      }
    } else {
      if (ch === '"') inString = true;
      fixed += ch;
    }
  }
  try {
    const ok = tryParse(fixed);
    if (ok) return ok;
  } catch {}
  if (!text.startsWith('{')) {
    try {
      const decoded = Buffer.from(text, 'base64').toString('utf8').trim();
      const ok = tryParse(decoded);
      if (ok) return ok;
    } catch {}
  }
  throw Object.assign(new Error('FIREBASE_SERVICE_ACCOUNT_JSON bukan JSON yang valid.'), { status: 500 });
}

export function getFirebaseAdmin() {
  if (!firebaseInitialized) {
    const serviceAccount = parseServiceAccountJson(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    firebaseInitialized = true;
  }
  return { admin, db: admin.firestore() };
}

export async function requireAuthUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    throw Object.assign(new Error('Silakan login kembali.'), { status: 401 });
  }
  const { admin: adm, db } = getFirebaseAdmin();
  let decoded;
  try {
    decoded = await adm.auth().verifyIdToken(header.slice(7), true);
  } catch {
    throw Object.assign(new Error('Sesi login tidak valid. Silakan login kembali.'), { status: 401 });
  }
  const uid = decoded.uid;
  const ownerUidCandidates = [
    process.env.ADMIN_UID,
    process.env.VITE_ADMIN_UID,
    'TdRrSnNluBOJCgnY3aRzBKMNlpZ2',
  ]
    .map((v) => String(v || '').trim())
    .filter(Boolean);
  const owner = ownerUidCandidates.includes(uid);
  const snap = await db.doc(`users/${uid}`).get();
  const status = snap.exists ? snap.data().status : null;
  if (!owner && status !== 'approved') {
    throw Object.assign(new Error('Akun belum disetujui atau tidak memiliki akses.'), { status: 403 });
  }
  return { uid, owner, db, admin: adm, status };
}

export function getDriveOAuthConfig() {
  const clientId = String(process.env.GOOGLE_OAUTH_CLIENT_ID || '').trim();
  const clientSecret = String(process.env.GOOGLE_OAUTH_CLIENT_SECRET || '').trim();
  const encryptionSecret = String(process.env.GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY || '').trim();
  const missing = [];
  if (!clientId) missing.push('GOOGLE_OAUTH_CLIENT_ID');
  if (!clientSecret) missing.push('GOOGLE_OAUTH_CLIENT_SECRET');
  if (!encryptionSecret || encryptionSecret.length < 32) {
    missing.push('GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY');
  }
  return {
    configured: missing.length === 0,
    missing,
    clientId,
    clientSecret,
    encryptionSecret,
    scope: DRIVE_SCOPE,
  };
}

export function getAppBaseUrl(req = null) {
  const explicit = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  if (req) {
    const fwdHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    const fwdProto = String(req.headers['x-forwarded-proto'] || (req.secure ? 'https' : '') || '').split(',')[0].trim();
    if (fwdHost) {
      const proto = fwdProto || (fwdHost.startsWith('localhost') || fwdHost.startsWith('127.0.0.1') ? 'http' : 'https');
      return `${proto}://${fwdHost}`;
    }
  }
  const vercelUrl = String(process.env.VERCEL_URL || '').trim().replace(/\/+$/, '');
  if (vercelUrl) return vercelUrl.startsWith('http') ? vercelUrl : `https://${vercelUrl}`;
  return 'http://localhost:3000';
}

export function getDriveRedirectUri(req = null) {
  const explicit = String(process.env.GOOGLE_OAUTH_REDIRECT_URI || '').trim();
  if (explicit) return explicit;
  return `${getAppBaseUrl(req)}/api/drive-callback`;
}

function getEncryptionKeyBuffer() {
  const { encryptionSecret } = getDriveOAuthConfig();
  if (!encryptionSecret || encryptionSecret.length < 32) {
    throw Object.assign(
      new Error('GOOGLE_OAUTH_TOKEN_ENCRYPTION_KEY belum diatur (minimal 32 karakter).'),
      { status: 500 }
    );
  }
  return crypto.createHash('sha256').update(encryptionSecret, 'utf8').digest();
}

export function encryptSecret(plaintext) {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(payload) {
  const parts = String(payload || '').split('.');
  if (parts.length !== 3) {
    throw new Error('Format token terenkripsi tidak valid.');
  }
  const key = getEncryptionKeyBuffer();
  const iv = Buffer.from(parts[0], 'base64url');
  const tag = Buffer.from(parts[1], 'base64url');
  const data = Buffer.from(parts[2], 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

export function parseCookies(cookieHeader) {
  const out = {};
  const raw = String(cookieHeader || '');
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function signStatePayload(payloadObj) {
  const key = getEncryptionKeyBuffer();
  const body = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyStatePayload(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const key = getEncryptionKeyBuffer();
  const expected = crypto.createHmac('sha256', key).update(body).digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function createDriveAuthUrl(db, uid, openerOrigin, req = null) {
  const cfg = getDriveOAuthConfig();
  if (!cfg.configured) {
    throw Object.assign(
      new Error(`Konfigurasi Google OAuth belum lengkap: ${cfg.missing.join(', ')}`),
      { status: 500 }
    );
  }
  const jti = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const nonceHash = sha256Hex(nonce);
  const expiresAt = Date.now() + STATE_TTL_MS;
  const redirectUri = getDriveRedirectUri(req);

  await db.doc(`driveOAuthStates/${jti}`).set({
    uid,
    nonceHash,
    openerOrigin: openerOrigin || getAppBaseUrl(req),
    redirectUri,
    expiresAt,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const state = signStatePayload({ jti, uid, exp: expiresAt });
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: DRIVE_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  });

  return {
    url: `${OAUTH_AUTHORIZE_URL}?${params.toString()}`,
    nonce,
    stateCookieName: STATE_COOKIE_NAME,
    redirectUri,
  };
}

export async function consumeDriveOAuthState(db, incomingState, cookieNonce) {
  const verified = verifyStatePayload(incomingState);
  if (!verified || !verified.jti || !verified.uid || !verified.exp) {
    return null;
  }
  if (Date.now() > Number(verified.exp)) {
    return null;
  }
  const stateRef = db.doc(`driveOAuthStates/${verified.jti}`);
  const snap = await stateRef.get();
  if (!snap.exists) return null;
  const data = snap.data();
  await stateRef.delete().catch(() => {});

  if (data.uid !== verified.uid || Date.now() > Number(data.expiresAt || 0)) {
    return null;
  }
  if (!cookieNonce) return null;
  const expected = Buffer.from(String(data.nonceHash || ''), 'utf8');
  const actual = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return null;
  }
  return {
    uid: data.uid,
    openerOrigin: data.openerOrigin || getAppBaseUrl(),
    redirectUri: data.redirectUri || getDriveRedirectUri(),
  };
}

export async function exchangeCodeForTokens(code, redirectUri = null) {
  const cfg = getDriveOAuthConfig();
  const body = new URLSearchParams({
    code: String(code || ''),
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: redirectUri || getDriveRedirectUri(),
    grant_type: 'authorization_code',
  });
  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) {
    throw Object.assign(
      new Error(data.error_description || data.error || 'Gagal menukar kode OAuth Google Drive.'),
      { status: 400 }
    );
  }
  return data;
}

export async function fetchDriveUserProfile(accessToken) {
  const res = await fetch(`${DRIVE_ABOUT_URL}?fields=user(emailAddress,displayName),storageQuota`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error?.message || 'Gagal membaca profil Google Drive.'), {
      status: res.status || 502,
    });
  }
  return data;
}

export async function ensureAmanAjaDriveRootFolder(accessToken, uid, existingFolderId = null) {
  if (existingFolderId) {
    const checkRes = await fetch(
      `${DRIVE_FILES_URL}/${encodeURIComponent(existingFolderId)}?fields=id,name,trashed`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (checkRes.ok) {
      const folder = await checkRes.json().catch(() => null);
      if (folder?.id && !folder.trashed) return folder.id;
    }
  }

  const q = encodeURIComponent(
    `mimeType = 'application/vnd.google-apps.folder' and trashed = false and appProperties has { key='amanAjaRoot' and value='true' } and appProperties has { key='amanAjaUid' and value='${uid}' }`
  );
  const listRes = await fetch(`${DRIVE_FILES_URL}?q=${q}&fields=files(id,name)&pageSize=1`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (listRes.ok) {
    const listData = await listRes.json().catch(() => ({}));
    if (listData.files?.[0]?.id) return listData.files[0].id;
  }

  const createRes = await fetch(`${DRIVE_FILES_URL}?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'AMAN AJA',
      mimeType: 'application/vnd.google-apps.folder',
      appProperties: {
        amanAjaRoot: 'true',
        amanAjaUid: uid,
      },
    }),
  });
  const created = await createRes.json().catch(() => ({}));
  if (!createRes.ok || !created.id) {
    throw Object.assign(
      new Error(created.error?.message || 'Gagal membuat folder AMAN AJA di Google Drive.'),
      { status: createRes.status || 502 }
    );
  }
  return created.id;
}

export async function saveMemberDriveConnection(db, uid, tokenResponse) {
  const tokenRef = db.doc(`driveTokens/${uid}`);
  const existingSnap = await tokenRef.get();
  const existingData = existingSnap.exists ? existingSnap.data() : {};

  let refreshToken = tokenResponse.refresh_token || '';
  if (!refreshToken && existingData.encryptedRefreshToken) {
    try {
      refreshToken = decryptSecret(existingData.encryptedRefreshToken);
    } catch {
      refreshToken = '';
    }
  }
  if (!refreshToken) {
    throw Object.assign(
      new Error(
        'Google tidak mengirim refresh token permanen. Coba hubungkan ulang dan pastikan izin Google Drive disetujui.'
      ),
      { status: 400 }
    );
  }

  const about = await fetchDriveUserProfile(tokenResponse.access_token);
  const rootFolderId = await ensureAmanAjaDriveRootFolder(
    tokenResponse.access_token,
    uid,
    existingData.rootFolderId || null
  );

  const encryptedRefreshToken = encryptSecret(refreshToken);
  const expiresIn = Number(tokenResponse.expires_in || 3600);
  accessTokenCache.set(uid, {
    accessToken: tokenResponse.access_token,
    expiresAt: Date.now() + Math.max(60, expiresIn - 90) * 1000,
  });

  await tokenRef.set(
    {
      uid,
      status: 'connected',
      googleEmail: about.user?.emailAddress || '',
      googleName: about.user?.displayName || '',
      rootFolderId,
      encryptedRefreshToken,
      scope: tokenResponse.scope || DRIVE_SCOPE,
      reconnectReason: admin.firestore.FieldValue.delete(),
      connectedAt: existingData.connectedAt || admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return {
    googleEmail: about.user?.emailAddress || '',
    rootFolderId,
  };
}

export async function getMemberDriveAccess(db, uid) {
  const cfg = getDriveOAuthConfig();
  if (!cfg.configured) {
    throw Object.assign(
      new Error(`Konfigurasi Google OAuth belum lengkap: ${cfg.missing.join(', ')}`),
      { status: 500 }
    );
  }

  const tokenRef = db.doc(`driveTokens/${uid}`);
  const snap = await tokenRef.get();
  if (!snap.exists) {
    throw Object.assign(
      new Error('Google Drive belum terhubung untuk akun ini. Silakan hubungkan Google Drive terlebih dahulu.'),
      { status: 401, code: 'DRIVE_NOT_CONNECTED' }
    );
  }

  const data = snap.data();
  if (data.status !== 'connected' || !data.encryptedRefreshToken) {
    throw Object.assign(
      new Error('Koneksi Google Drive kedaluwarsa atau dicabut. Silakan hubungkan ulang Google Drive Anda.'),
      { status: 401, code: 'DRIVE_RECONNECT_REQUIRED' }
    );
  }

  const cached = accessTokenCache.get(uid);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      accessToken: cached.accessToken,
      rootFolderId: data.rootFolderId || null,
      googleEmail: data.googleEmail || '',
    };
  }

  let refreshToken;
  try {
    refreshToken = decryptSecret(data.encryptedRefreshToken);
  } catch {
    await tokenRef.set(
      {
        status: 'reconnect_required',
        reconnectReason: 'Token tersimpan tidak dapat didekripsi.',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    throw Object.assign(
      new Error('Koneksi Google Drive perlu diperbarui. Silakan hubungkan ulang Google Drive Anda.'),
      { status: 401, code: 'DRIVE_RECONNECT_REQUIRED' }
    );
  }

  const body = new URLSearchParams({
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  const res = await fetch(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const refreshed = await res.json().catch(() => ({}));

  if (!res.ok || !refreshed.access_token) {
    accessTokenCache.delete(uid);
    const errCode = String(refreshed.error || '');
    if (errCode === 'invalid_grant' || res.status === 400 || res.status === 401) {
      await tokenRef.set(
        {
          status: 'reconnect_required',
          reconnectReason: refreshed.error_description || errCode || 'Token dicabut atau kedaluwarsa.',
          encryptedRefreshToken: admin.firestore.FieldValue.delete(),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      throw Object.assign(
        new Error('Koneksi Google Drive dicabut atau kedaluwarsa. Silakan hubungkan ulang Google Drive Anda.'),
        { status: 401, code: 'DRIVE_RECONNECT_REQUIRED' }
      );
    }
    throw Object.assign(
      new Error(refreshed.error_description || 'Gagal memperbarui sesi Google Drive. Coba lagi.'),
      { status: 502 }
    );
  }

  const expiresIn = Number(refreshed.expires_in || 3600);
  accessTokenCache.set(uid, {
    accessToken: refreshed.access_token,
    expiresAt: Date.now() + Math.max(60, expiresIn - 90) * 1000,
  });

  const rootFolderId = await ensureAmanAjaDriveRootFolder(
    refreshed.access_token,
    uid,
    data.rootFolderId || null
  );
  if (rootFolderId !== data.rootFolderId) {
    await tokenRef.set(
      { rootFolderId, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
      { merge: true }
    );
  }

  return {
    accessToken: refreshed.access_token,
    rootFolderId,
    googleEmail: data.googleEmail || '',
  };
}

export async function disconnectMemberDrive(db, uid) {
  accessTokenCache.delete(uid);
  const tokenRef = db.doc(`driveTokens/${uid}`);
  const snap = await tokenRef.get();
  if (snap.exists && snap.data().encryptedRefreshToken) {
    try {
      const refreshToken = decryptSecret(snap.data().encryptedRefreshToken);
      await fetch(`${OAUTH_REVOKE_URL}?token=${encodeURIComponent(refreshToken)}`, {
        method: 'POST',
      }).catch(() => {});
    } catch {
      // Ignore decrypt errors during disconnect
    }
  }
  await tokenRef.delete().catch(() => {});
}

export function mapDriveApiError(status, payload, fallbackMessage = 'Operasi Google Drive gagal.') {
  const errObj = payload?.error || {};
  const reason = errObj?.errors?.[0]?.reason || '';
  const message = errObj?.message || fallbackMessage;

  if (reason === 'storageQuotaExceeded' || /storage quota|quota exceeded/i.test(message)) {
    return Object.assign(
      new Error('Kuota Google Drive Anda penuh. Kosongkan ruang Drive terlebih dahulu; file lama tetap aman.'),
      { status: 507, code: 'DRIVE_QUOTA_EXCEEDED' }
    );
  }
  if (status === 401) {
    return Object.assign(
      new Error('Koneksi Google Drive kedaluwarsa atau dicabut. Silakan hubungkan ulang Google Drive Anda.'),
      { status: 401, code: 'DRIVE_RECONNECT_REQUIRED' }
    );
  }
  if (status === 403 && /rateLimitExceeded|userRateLimitExceeded/i.test(reason)) {
    return Object.assign(
      new Error('Batas permintaan Google Drive sementara tercapai. Tunggu beberapa saat lalu coba lagi.'),
      { status: 429, code: 'DRIVE_RATE_LIMIT' }
    );
  }
  if (status === 404) {
    return Object.assign(new Error('File tidak ditemukan di Google Drive Anda.'), { status: 404 });
  }
  return Object.assign(new Error(message), { status: status >= 400 ? status : 502 });
}

export async function createDriveResumableSession({
  accessToken,
  metadata,
  contentLength,
  contentType,
  originHeader,
}) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': contentType || 'application/octet-stream',
  };
  if (Number.isFinite(contentLength) && contentLength >= 0) {
    headers['X-Upload-Content-Length'] = String(contentLength);
  }
  if (originHeader) {
    headers.Origin = originHeader;
  }

  const res = await fetch(
    `${DRIVE_UPLOAD_URL}?uploadType=resumable&fields=id,name,mimeType,size,sha256Checksum`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify(metadata),
    }
  );
  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    throw mapDriveApiError(res.status, errPayload, 'Gagal membuat sesi upload Google Drive.');
  }
  const uploadUrl = res.headers.get('location');
  if (!uploadUrl) {
    throw Object.assign(new Error('Google Drive tidak mengembalikan URL sesi upload.'), { status: 502 });
  }
  return uploadUrl;
}

export async function uploadBufferResumableToDrive({
  accessToken,
  buffer,
  metadata,
  contentType,
  chunkSize = 5 * 1024 * 1024,
}) {
  const total = buffer.length;
  const uploadUrl = await createDriveResumableSession({
    accessToken,
    metadata,
    contentLength: total,
    contentType,
  });

  if (total === 0) {
    const emptyRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Length': '0',
        'Content-Type': contentType || 'application/octet-stream',
      },
      body: Buffer.alloc(0),
    });
    const emptyData = await emptyRes.json().catch(() => ({}));
    if (!emptyRes.ok) {
      throw mapDriveApiError(emptyRes.status, emptyData, 'Gagal mengunggah file kosong ke Google Drive.');
    }
    return emptyData;
  }

  let offset = 0;
  let lastData = null;
  while (offset < total) {
    const end = Math.min(offset + chunkSize, total);
    const chunk = buffer.subarray(offset, end);
    let attempts = 0;
    let uploadedChunk = false;
    while (!uploadedChunk && attempts < 3) {
      attempts++;
      const res = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Length': String(chunk.length),
          'Content-Range': `bytes ${offset}-${end - 1}/${total}`,
          'Content-Type': contentType || 'application/octet-stream',
        },
        body: chunk,
      });
      if (res.status === 308) {
        const range = res.headers.get('range');
        if (range) {
          const match = range.match(/bytes=0-(\d+)/);
          offset = match ? Number(match[1]) + 1 : end;
        } else {
          offset = end;
        }
        uploadedChunk = true;
      } else if (res.ok) {
        lastData = await res.json().catch(() => ({}));
        offset = total;
        uploadedChunk = true;
      } else if (res.status >= 500 && attempts < 3) {
        await new Promise((r) => setTimeout(r, 600 * attempts));
      } else {
        const errPayload = await res.json().catch(() => ({}));
        throw mapDriveApiError(res.status, errPayload, 'Upload chunk ke Google Drive gagal.');
      }
    }
  }
  return lastData;
}

export async function getDriveFileMetadata(accessToken, fileId) {
  const res = await fetch(
    `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?fields=id,name,mimeType,size,sha256Checksum,trashed,appProperties`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw mapDriveApiError(res.status, data, 'Gagal memverifikasi file di Google Drive.');
  }
  return data;
}

export async function findExistingMigratedDriveFile(accessToken, rootFolderId, uid, itemId) {
  const q = encodeURIComponent(
    `'${rootFolderId}' in parents and trashed = false and appProperties has { key='amanAjaUid' and value='${uid}' } and appProperties has { key='amanAjaItemId' and value='${itemId}' }`
  );
  const res = await fetch(
    `${DRIVE_FILES_URL}?q=${q}&fields=files(id,name,mimeType,size,sha256Checksum,appProperties)&pageSize=1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return data.files?.[0] || null;
}

export function compressLosslessIfBeneficial(buffer) {
  const originalSha256 = sha256Hex(buffer);
  const originalSize = buffer.length;
  if (originalSize < 1024) {
    return {
      compression: 'none',
      buffer,
      originalSize,
      storedSize: originalSize,
      originalSha256,
      storedSha256: originalSha256,
    };
  }
  const compressed = zlib.gzipSync(buffer, { level: 6 });
  if (compressed.length <= originalSize * 0.95 && originalSize - compressed.length >= 512) {
    const restored = zlib.gunzipSync(compressed);
    const restoredSha256 = sha256Hex(restored);
    if (restoredSha256 === originalSha256 && restored.length === originalSize) {
      return {
        compression: 'gzip',
        buffer: compressed,
        originalSize,
        storedSize: compressed.length,
        originalSha256,
        storedSha256: sha256Hex(compressed),
      };
    }
  }
  return {
    compression: 'none',
    buffer,
    originalSize,
    storedSize: originalSize,
    originalSha256,
    storedSha256: originalSha256,
  };
}

export function decompressLosslessAndVerify(buffer, expectedOriginalSha256) {
  const restored = zlib.gunzipSync(buffer);
  const restoredSha256 = sha256Hex(restored);
  if (expectedOriginalSha256 && restoredSha256 !== expectedOriginalSha256) {
    throw Object.assign(
      new Error('Verifikasi integritas SHA-256 gagal saat memulihkan file.'),
      { status: 500 }
    );
  }
  return restored;
}

export function sendDriveError(res, error) {
  res.status(error.status || 500).json({
    error: error.message || 'Terjadi kesalahan server Google Drive.',
    code: error.code || undefined,
  });
}
