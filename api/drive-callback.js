import {
  consumeDriveOAuthState,
  exchangeCodeForTokens,
  getAppBaseUrl,
  getFirebaseAdmin,
  parseCookies,
  saveMemberDriveConnection,
} from '../lib/drive.js';

const STATE_COOKIE_NAME = 'aman_drive_oauth_nonce';

function renderCallbackHtml({ success, googleEmail = '', error = '', targetOrigin }) {
  const payload = success
    ? { type: 'AMAN_DRIVE_AUTH_SUCCESS', googleEmail }
    : { type: 'AMAN_DRIVE_AUTH_ERROR', error: error || 'Koneksi Google Drive gagal.' };
  const safePayload = JSON.stringify(payload).replace(/</g, '\\u003c');
  const safeTargetOrigin = JSON.stringify(targetOrigin || getAppBaseUrl()).replace(/</g, '\\u003c');
  const title = success ? 'Google Drive Terhubung' : 'Koneksi Google Drive Gagal';
  const heading = success ? 'Google Drive berhasil terhubung' : 'Koneksi Google Drive gagal';
  const detail = success
    ? `Akun ${googleEmail || 'Google'} siap digunakan di AMAN AJA. Jendela ini akan tertutup otomatis.`
    : error || 'Silakan tutup jendela ini dan coba hubungkan kembali dari AMAN AJA.';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#f5f6fb;color:#20243a;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px}
    .card{max-width:420px;background:#fff;border:1px solid #e7eaf3;border-radius:18px;padding:28px;text-align:center;box-shadow:0 12px 35px rgba(20,25,60,.08)}
    h2{margin:0 0 10px;font-size:19px}
    p{margin:0;font-size:14px;line-height:1.55;color:#5c6579}
  </style>
</head>
<body>
  <div class="card">
    <h2>${heading}</h2>
    <p>${detail.replace(/[<>&"]/g, '')}</p>
  </div>
  <script>
    (function () {
      var msg = ${safePayload};
      var origin = ${safeTargetOrigin};
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(msg, window.location.origin);
          if (origin && origin !== window.location.origin) {
            window.opener.postMessage(msg, origin);
          }
          setTimeout(function () { window.close(); }, 250);
          return;
        }
      } catch (e) {}
    })();
  </script>
</body>
</html>`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method Not Allowed');
  }

  const isHttps = req.headers['x-forwarded-proto'] === 'https' || req.secure;
  const clearAttrs = isHttps
    ? 'Path=/api/drive-callback; HttpOnly; Secure; SameSite=None; Max-Age=0'
    : 'Path=/api/drive-callback; HttpOnly; SameSite=Lax; Max-Age=0';
  res.setHeader('Set-Cookie', `${STATE_COOKIE_NAME}=; ${clearAttrs}`);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  const oauthError = req.query?.error;
  if (oauthError) {
    return res.status(400).send(
      renderCallbackHtml({
        success: false,
        error:
          oauthError === 'access_denied'
            ? 'Izin akses Google Drive dibatalkan oleh pengguna.'
            : `OAuth ditolak: ${String(oauthError)}`,
      })
    );
  }

  const code = String(req.query?.code || '');
  const state = String(req.query?.state || '');
  const cookies = parseCookies(req.headers.cookie);
  const cookieNonce = cookies[STATE_COOKIE_NAME];

  if (!code || !state) {
    return res.status(400).send(
      renderCallbackHtml({
        success: false,
        error: 'Parameter OAuth tidak lengkap.',
      })
    );
  }

  try {
    const { db } = getFirebaseAdmin();
    const verified = await consumeDriveOAuthState(db, state, cookieNonce);
    if (!verified) {
      return res.status(400).send(
        renderCallbackHtml({
          success: false,
          error: 'Sesi otorisasi tidak valid atau kedaluwarsa. Pastikan cookie browser diizinkan lalu coba lagi.',
        })
      );
    }

    const tokenData = await exchangeCodeForTokens(code, verified.redirectUri);
    const saved = await saveMemberDriveConnection(db, verified.uid, tokenData);

    return res.status(200).send(
      renderCallbackHtml({
        success: true,
        googleEmail: saved.googleEmail,
        targetOrigin: verified.openerOrigin,
      })
    );
  } catch (err) {
    return res.status(500).send(
      renderCallbackHtml({
        success: false,
        error: err.message || 'Terjadi kesalahan saat menghubungkan Google Drive.',
      })
    );
  }
}
