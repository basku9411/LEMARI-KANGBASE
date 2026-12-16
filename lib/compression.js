import zlib from 'node:zlib';
import { sha256Hex } from './crypto.js';

const MAX_COMPRESS_BYTES = 25 * 1024 * 1024;

export function decompressLossless(buffer, compression) {
  if (!compression || compression === 'none') {
    return buffer;
  }
  if (compression === 'gzip') {
    return zlib.gunzipSync(buffer);
  }
  if (compression === 'br') {
    return zlib.brotliDecompressSync(buffer);
  }
  throw Object.assign(new Error(`Metode kompresi tidak dikenal: ${compression}`), { status: 500 });
}

export function compressLosslessIfSmaller(buffer) {
  const input = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const originalSize = input.length;
  const originalSha256 = sha256Hex(input);

  if (originalSize === 0 || originalSize > MAX_COMPRESS_BYTES) {
    return {
      buffer: input,
      compression: 'none',
      originalSize,
      storedSize: originalSize,
      bytesSaved: 0,
      sha256: originalSha256,
    };
  }

  let bestBuffer = input;
  let bestCompression = 'none';

  const candidates = [
    {
      name: 'br',
      data: zlib.brotliCompressSync(input, {
        params: {
          [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
        },
      }),
    },
    {
      name: 'gzip',
      data: zlib.gzipSync(input, { level: 9 }),
    },
  ];

  for (const candidate of candidates) {
    if (candidate.data.length < bestBuffer.length) {
      const roundTrip = decompressLossless(candidate.data, candidate.name);
      if (sha256Hex(roundTrip) === originalSha256) {
        bestBuffer = candidate.data;
        bestCompression = candidate.name;
      }
    }
  }

  return {
    buffer: bestBuffer,
    compression: bestCompression,
    originalSize,
    storedSize: bestBuffer.length,
    bytesSaved: originalSize - bestBuffer.length,
    sha256: originalSha256,
  };
}

export function decompressAndVerifySha256(buffer, compression, expectedSha256) {
  const raw = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const output = decompressLossless(raw, compression || 'none');
  const actualSha256 = sha256Hex(output);

  if (expectedSha256 && actualSha256 !== expectedSha256) {
    throw Object.assign(
      new Error('Verifikasi integritas SHA-256 gagal. Data unduhan tidak identik dengan file asli.'),
      { status: 500 }
    );
  }

  return {
    buffer: output,
    sha256: actualSha256,
    verified: Boolean(expectedSha256),
  };
}
