import {
  createDriveAuthUrl,
  disconnectMemberDrive,
  getAppBaseUrl,
  getDriveOAuthConfig,
  getDriveRedirectUri,
  getMemberDriveAccess,
  requireAuthUser,
  sendDriveError,
} from '../lib/drive.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  }
  try {
    const { uid, db } = await requireAuthUser(req);
    const body = req.body || {};
    const action = req.method === 'GET' ? String(req.query?.action || 'status') : String(body.action || 'status');

    if (action === 'status') {
      const cfg = getDriveOAuthConfig();
      const snap = await db.doc(`driveTokens/${uid}`).get();
      const data = snap.exists ? snap.data() : null;
      let connected = Boolean(cfg.configured && data && data.status === 'connected' && data.encryptedRefreshToken);
      let reconnectRequired = Boolean(data && data.status === 'reconnect_required');
      let reconnectReason = data?.reconnectReason || '';
      let googleEmail = data?.googleEmail || '';
      let rootFolderId = data?.rootFolderId || '';

      const shouldVerify = req.query?.verify === '1' || body.verify === true;
      if (connected && shouldVerify) {
        try {
          const access = await getMemberDriveAccess(db, uid);
          googleEmail = access.googleEmail || googleEmail;
          rootFolderId = access.rootFolderId || rootFolderId;
        } catch (err) {
          if (err.code === 'DRIVE_RECONNECT_REQUIRED' || err.code === 'DRIVE_NOT_CONNECTED') {
            connected = false;
            reconnectRequired = true;
            reconnectReason = err.message;
          }
        }
      }

      return res.status(200).json({
        configured: cfg.configured,
        missingConfig: cfg.missing,
        connected,
        reconnectRequired,
        reconnectReason,
        googleEmail,
        rootFolderId,
        redirectUri: getDriveRedirectUri(req),
      });
    }

    if (action === 'auth-url') {
      const openerOrigin = String(req.headers.origin || getAppBaseUrl(req));
      const { url, nonce, stateCookieName, redirectUri } = await createDriveAuthUrl(db, uid, openerOrigin, req);
      const isHttps = redirectUri.startsWith('https://') || req.headers['x-forwarded-proto'] === 'https' || req.secure;
      const cookieAttrs = isHttps
        ? 'Path=/api/drive-callback; HttpOnly; Secure; SameSite=None; Max-Age=600'
        : 'Path=/api/drive-callback; HttpOnly; SameSite=Lax; Max-Age=600';
      res.setHeader('Set-Cookie', `${stateCookieName}=${encodeURIComponent(nonce)}; ${cookieAttrs}`);
      return res.status(200).json({ url });
    }

    if (action === 'disconnect') {
      await disconnectMemberDrive(db, uid);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'Aksi OAuth Google Drive tidak dikenal.' });
  } catch (error) {
    sendDriveError(res, error);
  }
}
