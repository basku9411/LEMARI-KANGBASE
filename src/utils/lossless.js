function bufferToHex(arrayBuffer) {
  return Array.from(new Uint8Array(arrayBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256HexFromBuffer(arrayBuffer) {
  if (typeof crypto === 'undefined' || !crypto.subtle) return '';
  const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
  return bufferToHex(digest);
}

async function streamToUint8Array(readableStream) {
  const reader = readableStream.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.byteLength;
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function prepareLosslessUpload(file) {
  const originalSize = file.size;
  if (originalSize > 30 * 1024 * 1024 || typeof crypto === 'undefined' || !crypto.subtle) {
    return {
      uploadBlob: file,
      compression: 'none',
      originalSize,
      storedSize: originalSize,
      originalSha256: '',
      storedSha256: '',
    };
  }

  const originalBuffer = await file.arrayBuffer();
  const originalSha256 = await sha256HexFromBuffer(originalBuffer);

  if (
    originalSize >= 1024 &&
    typeof CompressionStream !== 'undefined' &&
    typeof DecompressionStream !== 'undefined'
  ) {
    try {
      const compressedStream = new Blob([originalBuffer])
        .stream()
        .pipeThrough(new CompressionStream('gzip'));
      const compressedBytes = await streamToUint8Array(compressedStream);

      if (
        compressedBytes.byteLength <= originalSize * 0.95 &&
        originalSize - compressedBytes.byteLength >= 512
      ) {
        const restoredStream = new Blob([compressedBytes])
          .stream()
          .pipeThrough(new DecompressionStream('gzip'));
        const restoredBytes = await streamToUint8Array(restoredStream);
        const restoredSha256 = await sha256HexFromBuffer(restoredBytes.buffer);

        if (
          restoredBytes.byteLength === originalSize &&
          restoredSha256 === originalSha256
        ) {
          const storedSha256 = await sha256HexFromBuffer(compressedBytes.buffer);
          return {
            uploadBlob: new Blob([compressedBytes], { type: 'application/gzip' }),
            compression: 'gzip',
            originalSize,
            storedSize: compressedBytes.byteLength,
            originalSha256,
            storedSha256,
          };
        }
      }
    } catch {
      // Fallback safely to original file untouched
    }
  }

  return {
    uploadBlob: file,
    compression: 'none',
    originalSize,
    storedSize: originalSize,
    originalSha256,
    storedSha256: originalSha256,
  };
}
