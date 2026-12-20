import crypto from 'node:crypto';
import { requireUser, sendError } from '../lib/server.js';
import { sha256Hex } from '../lib/crypto.js';
import {
  GOOGLE_DRIVE_SCOPES,
  getGoogleOAuthConfig,
  getStoredDriveConnection,
  isDriveOAuthConfigured,
} from '../lib/googleDrive.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak diizinkan.' });
  try {
    const { uid, db, admin } = await requireUser(req, { requireCloudinary: false });

    if (!isDriveOAuthConfigured()) {
      return res.status(500).json({
        error: 'Konfigurasi Google OAuth atau kunci enkripsi (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, DRIVE_TOKEN_ENCRYPTION_KEY) belum diatur di server.',
      });
    }

    const existingConn = await getStoredDriveConnection(db, uid);
    const needsConsent = Boolean(
      !existingConn?.encryptedRefreshToken ||
      existingConn?.needsReconnect ||
      req.body?.forceConsent
    );

    const { clientId, redirectUri } = getGoogleOAuthConfig(req);
    const state = crypto.randomBytes(24).toString('base64url');
    const nonce = crypto.randomBytes(24).toString('base64url');
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');

    await db.doc(`oauthStates/${state}`).set({
      uid,
      nonceHash: sha256Hex(nonce),
      codeVerifier,
      redirectUri,
      expiresAt: Date.now() + 10 * 60 * 1000,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const isHttps = Boolean(req.secure || req.headers['x-forwarded-proto'] === 'https' || redirectUri.startsWith('https://'));
    const cookieParts = [
      `oauth_drive_nonce=${nonce}`,
      'Path=/api/drive-oauth-callback',
      'Max-Age=600',
      'HttpOnly',
      isHttps ? 'SameSite=None' : 'SameSite=Lax',
    ];
    if (isHttps) cookieParts.push('Secure');
    res.setHeader('Set-Cookie', cookieParts.join('; '));

    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', GOOGLE_DRIVE_SCOPES.join(' '));
    authUrl.searchParams.set('access_type', 'offline');
    if (needsConsent) {
      authUrl.searchParams.set('prompt', 'consent');
    }
    authUrl.searchParams.set('include_granted_scopes', 'true');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');

    res.status(200).json({ url: authUrl.toString() });
  } catch (e) {
    sendError(res, e);
  }
}
