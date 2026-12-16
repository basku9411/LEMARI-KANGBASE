import crypto from 'node:crypto';

function getEncryptionKey() {
  const raw = String(process.env.DRIVE_TOKEN_ENCRYPTION_KEY || '').trim();
  if (!raw) {
    throw Object.assign(
      new Error('DRIVE_TOKEN_ENCRYPTION_KEY belum dikonfigurasi di server.'),
      { status: 500 }
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, 'hex');
  }

  try {
    const asBase64 = Buffer.from(raw, 'base64');
    if (asBase64.length === 32 && asBase64.toString('base64').replace(/=+$/, '') === raw.replace(/=+$/, '')) {
      return asBase64;
    }
  } catch {
    // Fall through to SHA-256 key derivation if not strict 32-byte base64
  }

  if (raw.length < 16) {
    throw Object.assign(
      new Error('DRIVE_TOKEN_ENCRYPTION_KEY minimal 16 karakter atau 64 karakter hex (256-bit).'),
      { status: 500 }
    );
  }

  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

export function sha256Hex(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function md5Hex(input) {
  return crypto.createHash('md5').update(input).digest('hex');
}

export function encryptSecretForUser(plaintext, uid) {
  if (!plaintext || typeof plaintext !== 'string') {
    throw new Error('Secret plaintext tidak valid.');
  }
  if (!uid || typeof uid !== 'string') {
    throw new Error('UID pemilik token tidak valid.');
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(uid, 'utf8'));

  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    v: 1,
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

export function decryptSecretForUser(payload, uid) {
  if (!payload || payload.alg !== 'aes-256-gcm' || !payload.iv || !payload.tag || !payload.ciphertext) {
    throw Object.assign(new Error('Format token terenkripsi tidak valid.'), { status: 500 });
  }
  if (!uid || typeof uid !== 'string') {
    throw Object.assign(new Error('UID pemilik token tidak valid.'), { status: 400 });
  }

  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, 'base64');
  const authTag = Buffer.from(payload.tag, 'base64');
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(uid, 'utf8'));
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function signDownloadTicket(claims) {
  const key = getEncryptionKey();
  const ticketKey = crypto.createHmac('sha256', key).update('aman-aja-drive-ticket-v1').digest();
  const payload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', ticketKey).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyDownloadTicket(ticket) {
  if (!ticket || typeof ticket !== 'string' || !ticket.includes('.')) {
    throw Object.assign(new Error('Tiket akses file tidak valid.'), { status: 401 });
  }
  const [payload, sig] = ticket.split('.');
  if (!payload || !sig) {
    throw Object.assign(new Error('Tiket akses file tidak lengkap.'), { status: 401 });
  }

  const key = getEncryptionKey();
  const ticketKey = crypto.createHmac('sha256', key).update('aman-aja-drive-ticket-v1').digest();
  const expectedSig = crypto.createHmac('sha256', ticketKey).update(payload).digest();
  const actualSig = Buffer.from(sig, 'base64url');

  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    throw Object.assign(new Error('Tanda tangan tiket file tidak valid.'), { status: 401 });
  }

  let claims;
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw Object.assign(new Error('Isi tiket file tidak valid.'), { status: 401 });
  }

  if (!claims?.uid || !claims?.itemId || !claims?.exp || Date.now() > Number(claims.exp)) {
    throw Object.assign(new Error('Tautan file sementara sudah kedaluwarsa. Muat ulang aplikasi.'), { status: 401 });
  }

  return claims;
}
