const MAX_BROWSER_COMPRESS_BYTES = 20 * 1024 * 1024;

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Browser(blob) {
  if (!blob || typeof globalThis.crypto?.subtle?.digest !== 'function') {
    return null;
  }
  const buf = await blob.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
  return toHex(digest);
}

export async function verifyBlobSha256(blob, expectedSha256) {
  if (!expectedSha256) return true;
  const actual = await sha256Browser(blob);
  if (!actual) return true;
  return actual.toLowerCase() === String(expectedSha256).toLowerCase();
}

export async function tryLosslessCompressBrowser(file) {
  const originalSha256 = await sha256Browser(file);
  if (
    !file ||
    typeof CompressionStream === 'undefined' ||
    Number(file.size || 0) <= 0 ||
    Number(file.size || 0) > MAX_BROWSER_COMPRESS_BYTES
  ) {
    return { payload: file, compression: 'none', sha256: originalSha256 };
  }

  try {
    const stream = file.stream().pipeThrough(new CompressionStream('gzip'));
    const compressedBlob = await new Response(stream).blob();

    if (compressedBlob.size > 0 && compressedBlob.size < file.size) {
      if (typeof DecompressionStream !== 'undefined' && originalSha256) {
        const checkBlob = await new Response(
          compressedBlob.stream().pipeThrough(new DecompressionStream('gzip'))
        ).blob();
        const checkSha = await sha256Browser(checkBlob);
        if (checkSha !== originalSha256) {
          return { payload: file, compression: 'none', sha256: originalSha256 };
        }
      }
      return { payload: compressedBlob, compression: 'gzip', sha256: originalSha256 };
    }
  } catch {
    // Fallback cleanly to uncompressed file
  }

  return { payload: file, compression: 'none', sha256: originalSha256 };
}
