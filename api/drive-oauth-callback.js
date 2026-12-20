import crypto from 'node:crypto';
import { firebaseAdminServices } from '../lib/server.js';
import { sha256Hex } from '../lib/crypto.js';
import {
  ensureAmanAjaDriveFolder,
  getGoogleOAuthConfig,
  getStoredDriveConnection,
  saveDriveConnection,
} from '../lib/googleDrive.js';

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function renderCallbackHtml(statusCode, payload, message) {
  const safeMsg = String(message || '').replace(/[<>&"]/g, '');
  const html = `<!doctype html>
<html lang="id">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Koneksi Google Drive - AMAN AJA</title></head>
<body style="font-family:sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;background:#f6f7fb;color:#20243a;text-align:center;">
  <div style="max-width:420px;background:#fff;padding:28px;border-radius:18px;box-shadow:0 12px 35px rgba(0,0,0,.08);">
    <h2 style="margin:0 0 10px;font-size:18px;">AMAN AJA • Google Drive</h2>
    <p style="margin:0;font-size:14px;line-height:1.5;color:#5a647a;">${safeMsg}</p>
  </div>
  <script>
    (function () {
      var data = ${escapeJsonForScript(payload)};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(data, window.location.origin);
          setTimeout(function () { window.close(); }, 350);
          return;
        }
      } catch (e) {}
      if (data && data.type === 'AMAN_DRIVE_OAUTH_SUCCESS') {
        var nextUrl = '/?drive_oauth=success' + (data.email ? '&email=' + encodeURIComponent(data.email) : '');
        setTimeout(function () { window.location.replace(nextUrl); }, 500);
      } else if (data && data.type === 'AMAN_DRIVE_OAUTH_ERROR') {
        var errUrl = '/?drive_oauth=error&error=' + encodeURIComponent(data.error || 'Gagal menghubungkan Google Drive.');
        setTimeout(function () { window.location.replace(errUrl); }, 1400);
      }
    })();
  </script>
</body>
</html>`;
  return { statusCode, html };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).send('Metode tidak diizinkan.');

  const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https');
  const clearParts = [
    'oauth_drive_nonce=',
    'Path=/api/drive-oauth-callback',
    'Max-Age=0',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) clearParts.push('Secure');
  res.setHeader('Set-Cookie', clearParts.join('; '));
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  try {
    const query = req.query || {};
    const oauthError = query.error;
    if (oauthError) {
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Koneksi Google Drive dibatalkan.' },
        'Koneksi Google Drive dibatalkan. Anda dapat menutup jendela ini.'
      );
      return res.status(statusCode).send(html);
    }

    const code = typeof query.code === 'string' ? query.code : '';
    const state = typeof query.state === 'string' ? query.state : '';
    if (!code || !state) {
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Parameter OAuth tidak lengkap.' },
        'Parameter OAuth tidak lengkap. Silakan coba hubungkan ulang.'
      );
      return res.status(statusCode).send(html);
    }

    const { admin, db } = firebaseAdminServices();
    const stateRef = db.doc(`oauthStates/${state}`);
    const stateSnap = await stateRef.get();
    if (!stateSnap.exists) {
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Sesi OAuth tidak valid atau sudah dipakai.' },
        'Sesi OAuth tidak valid atau sudah kedaluwarsa. Silakan ulangi.'
      );
      return res.status(statusCode).send(html);
    }

    const stateData = stateSnap.data();
    await stateRef.delete();

    if (!stateData?.uid || Date.now() > Number(stateData.expiresAt || 0)) {
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Sesi OAuth telah kedaluwarsa.' },
        'Sesi OAuth telah kedaluwarsa. Silakan coba lagi.'
      );
      return res.status(statusCode).send(html);
    }

    const cookies = parseCookies(req.headers.cookie);
    const cookieNonce = cookies.oauth_drive_nonce || '';
    if (cookieNonce) {
      const expectedBuf = Buffer.from(String(stateData.nonceHash || ''), 'hex');
      const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'hex');
      if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
        const { statusCode, html } = renderCallbackHtml(
          403,
          { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Validasi CSRF OAuth gagal.' },
          'Validasi keamanan OAuth gagal. Silakan coba hubungkan kembali.'
        );
        return res.status(statusCode).send(html);
      }
    }

    const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig(req);
    const effectiveRedirectUri = stateData.redirectUri || redirectUri;

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: effectiveRedirectUri,
        grant_type: 'authorization_code',
        code_verifier: stateData.codeVerifier,
      }),
    });

    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.access_token) {
      const msg = tokenData.error_description || tokenData.error || 'Gagal menukar kode OAuth dengan token.';
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: msg },
        `Gagal menghubungkan Google Drive: ${msg}`
      );
      return res.status(statusCode).send(html);
    }

    const existingConn = await getStoredDriveConnection(db, stateData.uid);
    const refreshToken = tokenData.refresh_token;
    if (!refreshToken && !existingConn?.encryptedRefreshToken) {
      const { statusCode, html } = renderCallbackHtml(
        400,
        { type: 'AMAN_DRIVE_OAUTH_ERROR', error: 'Google tidak mengirim refresh token. Cabut akses lama lalu hubungkan ulang.' },
        'Google tidak mengirim refresh token. Silakan cabut akses AMAN AJA di akun Google Anda lalu hubungkan ulang.'
      );
      return res.status(statusCode).send(html);
    }

    let driveEmail = existingConn?.email || '';
    try {
      const profileRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json().catch(() => ({}));
        if (profileData.email) driveEmail = profileData.email;
      }
    } catch {
      // Optional userinfo lookup
    }

    const driveFolderId = await ensureAmanAjaDriveFolder(
      db,
      admin,
      stateData.uid,
      tokenData.access_token,
      existingConn?.driveFolderId || null
    );

    if (refreshToken) {
      await saveDriveConnection(db, admin, stateData.uid, {
        refreshToken,
        email: driveEmail,
        scope: tokenData.scope,
        driveFolderId,
      });
    } else {
      await db.doc(`users/${stateData.uid}/private/googleDrive`).set({
        email: driveEmail,
        driveFolderId,
        needsReconnect: false,
        reconnectReason: admin.firestore.FieldValue.delete(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
    }

    const { statusCode, html } = renderCallbackHtml(
      200,
      { type: 'AMAN_DRIVE_OAUTH_SUCCESS', email: driveEmail },
      `Google Drive (${driveEmail || 'Akun Google'}) berhasil terhubung! Jendela ini akan tertutup otomatis.`
    );
    return res.status(statusCode).send(html);
  } catch (e) {
    const { statusCode, html } = renderCallbackHtml(
      500,
      { type: 'AMAN_DRIVE_OAUTH_ERROR', error: e.message || 'Kesalahan server saat menghubungkan Google Drive.' },
      e.message || 'Terjadi kesalahan server saat menghubungkan Google Drive.'
    );
    return res.status(statusCode).send(html);
  }
}
