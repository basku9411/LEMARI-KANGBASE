export function createRootNavEntry() {
  return {
    activeView: 'vault',
    category: 'all',
    currentFolder: null,
    overlay: null,
  };
}

export function isSameOverlay(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.type === b.type && (a.value ?? null) === (b.value ?? null) && (a.itemId ?? null) === (b.itemId ?? null);
}

export function isSameNavEntry(a, b) {
  if (!a || !b) return false;
  return (
    (a.activeView || 'vault') === (b.activeView || 'vault') &&
    (a.category || 'all') === (b.category || 'all') &&
    (a.currentFolder || null) === (b.currentFolder || null) &&
    isSameOverlay(a.overlay || null, b.overlay || null)
  );
}

export function normalizeNavEntry(entry = {}) {
  return {
    activeView: entry.activeView === 'members' ? 'members' : 'vault',
    category: entry.category || 'all',
    currentFolder: entry.currentFolder || null,
    overlay: entry.overlay ? { ...entry.overlay } : null,
  };
}

export function buildHashForNavEntry(entry) {
  const norm = normalizeNavEntry(entry);
  if (norm.activeView === 'members') {
    if (norm.overlay?.type === 'drive') return '#aman-members/drive';
    return '#aman-members';
  }
  const baseParts = ['vault', encodeURIComponent(norm.category || 'all')];
  if (norm.currentFolder) {
    baseParts.push('folder', encodeURIComponent(norm.currentFolder));
  }
  if (norm.overlay?.type === 'preview' && norm.overlay.itemId) {
    baseParts.push('preview', encodeURIComponent(norm.overlay.itemId));
  } else if (norm.overlay?.type === 'drive') {
    baseParts.push('drive');
  }
  return `#aman-${baseParts.join('/')}`;
}

const VALID_CATEGORIES = new Set(['all', 'photo', 'video', 'document', 'identity', 'link', 'note']);

export function parseHashToNavEntry(rawHash) {
  const hash = String(rawHash || '').trim();
  if (!hash || !hash.startsWith('#aman-')) return null;
  const body = hash.slice('#aman-'.length);
  if (!body) return null;

  // Legacy short hashes compatibility
  if (body === 'anggota' || body === 'members') {
    return normalizeNavEntry({ activeView: 'members', category: 'all', currentFolder: null, overlay: null });
  }
  if (body === 'members/drive') {
    return normalizeNavEntry({ activeView: 'members', category: 'all', currentFolder: null, overlay: { type: 'drive' } });
  }
  if (body.startsWith('vault/')) {
    const parts = body.slice('vault/'.length).split('/').filter(Boolean);
    const decodedCat = decodeURIComponent(parts[0] || 'all');
    const category = VALID_CATEGORIES.has(decodedCat) ? decodedCat : 'all';
    let currentFolder = null;
    let overlay = null;
    for (let i = 1; i < parts.length; i++) {
      const token = parts[i];
      if (token === 'folder' && parts[i + 1]) {
        currentFolder = decodeURIComponent(parts[i + 1]);
        i++;
      } else if (token === 'preview' && parts[i + 1]) {
        overlay = { type: 'preview', itemId: decodeURIComponent(parts[i + 1]) };
        i++;
      } else if (token === 'drive') {
        overlay = { type: 'drive' };
      }
    }
    return normalizeNavEntry({ activeView: 'vault', category, currentFolder, overlay });
  }
  if (body.startsWith('folder-')) {
    const folderId = body.slice('folder-'.length);
    return folderId
      ? normalizeNavEntry({ activeView: 'vault', category: 'all', currentFolder: decodeURIComponent(folderId), overlay: null })
      : null;
  }
  if (VALID_CATEGORIES.has(body)) {
    return normalizeNavEntry({ activeView: 'vault', category: body, currentFolder: null, overlay: null });
  }
  return null;
}

const NAV_STORAGE_PREFIX = 'aman-aja-nav-route-';

export function getPersistedNavEntry(entry) {
  const norm = normalizeNavEntry(entry);
  const keepOverlay = norm.overlay?.type === 'preview' || norm.overlay?.type === 'drive';
  return {
    activeView: norm.activeView,
    category: norm.category,
    currentFolder: norm.currentFolder,
    overlay: keepOverlay ? { ...norm.overlay } : null,
  };
}

export function saveNavRouteToStorage(entry, uid) {
  if (!uid || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(`${NAV_STORAGE_PREFIX}${uid}`, JSON.stringify(getPersistedNavEntry(entry)));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadNavRouteFromStorage(uid) {
  if (!uid || typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(`${NAV_STORAGE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeNavEntry(getPersistedNavEntry(parsed));
  } catch {
    return null;
  }
}

export function clearNavRouteStorage(uid) {
  if (!uid || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(`${NAV_STORAGE_PREFIX}${uid}`);
  } catch {
    // Ignore
  }
}

export function isEditableElement(el) {
  if (!el || typeof el !== 'object') return false;
  const tag = String(el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  if (el.isContentEditable) return true;
  if (typeof el.closest === 'function' && el.closest('[contenteditable="true"], [contenteditable=""]')) {
    return true;
  }
  return false;
}

export function shouldHandleBackspaceKey(event, activeElement = null) {
  if (!event || event.key !== 'Backspace') return false;
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
    return false;
  }
  if (isEditableElement(event.target) || isEditableElement(activeElement)) {
    return false;
  }
  return true;
}

export function fileIdentityKey(file, folderId = null) {
  const name = String(file?.name || '').trim();
  const size = Number(file?.size || 0);
  const lastModified = file?.lastModified ?? '';
  return `${folderId || 'root'}::${name}::${size}::${lastModified}`;
}

export function filterDuplicateUploadFiles(rawFiles, existingQueue = [], existingVaultItems = [], folderId = null) {
  const targetFolderId = folderId || null;
  const activeQueueKeys = new Set();
  const activeQueueNameSize = new Set();

  for (const q of existingQueue) {
    if (!q || (q.status !== 'queued' && q.status !== 'uploading' && q.status !== 'saving')) continue;
    if ((q.folderId || null) !== targetFolderId) continue;
    activeQueueKeys.add(fileIdentityKey(q.file || q, targetFolderId));
    activeQueueNameSize.add(`${targetFolderId || 'root'}::${String(q.name || '').trim()}::${Number(q.size || 0)}`);
  }

  const vaultNameSize = new Set();
  for (const item of existingVaultItems) {
    if (!item) continue;
    if ((item.folderId || null) !== targetFolderId) continue;
    if (!item.name) continue;
    vaultNameSize.add(`${targetFolderId || 'root'}::${String(item.name).trim()}::${Number(item.size || 0)}`);
  }

  const batchKeys = new Set();
  const accepted = [];
  let skippedDuplicate = 0;

  for (const file of rawFiles || []) {
    if (!file) continue;
    const key = fileIdentityKey(file, targetFolderId);
    const nameSizeKey = `${targetFolderId || 'root'}::${String(file.name || '').trim()}::${Number(file.size || 0)}`;

    if (batchKeys.has(key) || activeQueueKeys.has(key) || activeQueueNameSize.has(nameSizeKey) || vaultNameSize.has(nameSizeKey)) {
      skippedDuplicate++;
      continue;
    }

    batchKeys.add(key);
    accepted.push(file);
  }

  return { accepted, skippedDuplicate };
}

export function resolvePreviewKind(item) {
  if (!item) return 'document';
  if (item.category === 'note') return 'note';
  if (item.category === 'link' || (!item.publicId && !item.driveFileId && item.url)) return 'link';

  const mime = String(item.mimeType || '').toLowerCase();
  const name = String(item.name || '').toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg|heic|avif)$/i.test(name) || (!mime && item.category === 'photo')) {
    return 'photo';
  }
  if (mime.startsWith('video/') || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(name) || (!mime && item.category === 'video')) {
    return 'video';
  }
  if (mime === 'application/pdf' || /\.pdf$/i.test(name)) {
    return 'pdf';
  }
  if (mime.startsWith('text/') || /\.(txt|csv|json|md|log|xml)$/i.test(name)) {
    return 'text';
  }
  return 'document';
}

