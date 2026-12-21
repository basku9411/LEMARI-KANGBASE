const VALID_CATEGORIES = new Set(['all', 'photo', 'video', 'document', 'identity', 'link', 'note']);
const NAV_STORAGE_PREFIX = 'aman-aja-nav-route:';
const LEGACY_CATEGORIES = ['all', 'photo', 'video', 'document', 'identity', 'link', 'note'];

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
  const category = VALID_CATEGORIES.has(entry.category) ? entry.category : 'all';
  const activeView = entry.activeView === 'members' ? 'members' : 'vault';
  const currentFolder = activeView === 'vault' && entry.currentFolder ? String(entry.currentFolder) : null;
  let overlay = null;
  if (entry.overlay && typeof entry.overlay === 'object' && entry.overlay.type) {
    overlay = { ...entry.overlay };
  }
  return {
    activeView,
    category,
    currentFolder,
    overlay,
  };
}

const NAV_HISTORY_PREFIX = 'aman-aja-nav-history:';
const VALID_MODALS = new Set(['folder', 'link', 'note']);

export function getPersistedNavEntry(entry) {
  const norm = normalizeNavEntry(entry);
  let persistedOverlay = null;
  if (norm.overlay?.type === 'drive') {
    persistedOverlay = { type: 'drive' };
  } else if (norm.overlay?.type === 'preview' && norm.overlay.itemId) {
    persistedOverlay = { type: 'preview', itemId: String(norm.overlay.itemId) };
  } else if (norm.overlay?.type === 'modal' && VALID_MODALS.has(norm.overlay.value)) {
    persistedOverlay = { type: 'modal', value: String(norm.overlay.value) };
  } else if (norm.overlay?.type === 'search') {
    persistedOverlay = { type: 'search' };
  }
  return {
    activeView: norm.activeView,
    category: norm.category,
    currentFolder: norm.currentFolder,
    overlay: persistedOverlay,
  };
}

export function buildHashForNavEntry(entry) {
  const norm = getPersistedNavEntry(entry);
  if (norm.activeView === 'members') {
    if (norm.overlay?.type === 'drive') return '#aman-members/drive';
    if (norm.overlay?.type === 'search') return '#aman-members/search';
    if (norm.overlay?.type === 'modal' && VALID_MODALS.has(norm.overlay.value)) {
      return `#aman-members/modal/${encodeURIComponent(norm.overlay.value)}`;
    }
    return '#aman-members';
  }
  const cat = encodeURIComponent(norm.category || 'all');
  const parts = [`#aman-vault/${cat}`];
  if (norm.currentFolder) {
    parts.push(`folder/${encodeURIComponent(norm.currentFolder)}`);
  }
  if (norm.overlay?.type === 'preview' && norm.overlay.itemId) {
    parts.push(`preview/${encodeURIComponent(norm.overlay.itemId)}`);
  } else if (norm.overlay?.type === 'drive') {
    parts.push('drive');
  } else if (norm.overlay?.type === 'modal' && VALID_MODALS.has(norm.overlay.value)) {
    parts.push(`modal/${encodeURIComponent(norm.overlay.value)}`);
  } else if (norm.overlay?.type === 'search') {
    parts.push('search');
  }
  return parts.join('/');
}

export function parseHashToNavEntry(rawHash) {
  if (!rawHash || typeof rawHash !== 'string') return null;
  const hash = rawHash.trim();
  if (!hash || hash === '#') return null;

  if (hash === '#aman-members' || hash === '#aman-anggota') {
    return normalizeNavEntry({ activeView: 'members', category: 'all', currentFolder: null, overlay: null });
  }
  if (hash.startsWith('#aman-members/')) {
    const tokens = hash.slice('#aman-members/'.length).split('/').filter(Boolean);
    let overlay = null;
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token === 'drive') {
        overlay = { type: 'drive' };
      } else if (token === 'search') {
        overlay = { type: 'search' };
      } else if (token === 'modal' && tokens[i + 1]) {
        const val = decodeURIComponent(tokens[i + 1]);
        if (VALID_MODALS.has(val)) overlay = { type: 'modal', value: val };
        i++;
      }
    }
    return normalizeNavEntry({ activeView: 'members', category: 'all', currentFolder: null, overlay });
  }

  if (hash.startsWith('#aman-vault/')) {
    const tokens = hash.slice('#aman-vault/'.length).split('/').filter(Boolean);
    if (!tokens.length) return createRootNavEntry();
    const category = decodeURIComponent(tokens[0]);
    let currentFolder = null;
    let overlay = null;
    for (let i = 1; i < tokens.length; i++) {
      const token = tokens[i];
      if (token === 'folder' && tokens[i + 1]) {
        currentFolder = decodeURIComponent(tokens[i + 1]);
        i++;
      } else if (token === 'preview' && tokens[i + 1]) {
        overlay = { type: 'preview', itemId: decodeURIComponent(tokens[i + 1]) };
        i++;
      } else if (token === 'drive') {
        overlay = { type: 'drive' };
      } else if (token === 'search') {
        overlay = { type: 'search' };
      } else if (token === 'modal' && tokens[i + 1]) {
        const val = decodeURIComponent(tokens[i + 1]);
        if (VALID_MODALS.has(val)) overlay = { type: 'modal', value: val };
        i++;
      }
    }
    return normalizeNavEntry({ activeView: 'vault', category, currentFolder, overlay });
  }

  if (hash.startsWith('#aman-folder-')) {
    const folderId = decodeURIComponent(hash.slice('#aman-folder-'.length));
    return folderId
      ? normalizeNavEntry({ activeView: 'vault', category: 'all', currentFolder: folderId, overlay: null })
      : createRootNavEntry();
  }

  if (hash.startsWith('#aman-')) {
    const legacy = decodeURIComponent(hash.slice('#aman-'.length));
    if (legacy === 'drive') {
      return normalizeNavEntry({ activeView: 'vault', category: 'all', currentFolder: null, overlay: { type: 'drive' } });
    }
    if (legacy === 'search') {
      return normalizeNavEntry({ activeView: 'vault', category: 'all', currentFolder: null, overlay: { type: 'search' } });
    }
    if (LEGACY_CATEGORIES.includes(legacy)) {
      return normalizeNavEntry({ activeView: 'vault', category: legacy, currentFolder: null, overlay: null });
    }
  }

  return null;
}

export function buildUrlForNavEntry(entry, locationObj = null) {
  const loc = locationObj || (typeof window !== 'undefined' ? window.location : null);
  const pathname = loc?.pathname || '/';
  const search = loc?.search || '';
  return `${pathname}${search}${buildHashForNavEntry(entry)}`;
}

export function getParentNavEntry(entry, folders = []) {
  const norm = normalizeNavEntry(entry);
  if (norm.overlay) {
    return { ...norm, overlay: null };
  }
  if (norm.activeView === 'members') {
    return createRootNavEntry();
  }
  if (norm.currentFolder) {
    const folder = Array.isArray(folders) ? folders.find((f) => f && f.id === norm.currentFolder) : null;
    if (folder?.parentId) {
      return normalizeNavEntry({
        activeView: 'vault',
        category: norm.category,
        currentFolder: folder.parentId,
        overlay: null,
      });
    }
    return normalizeNavEntry({
      activeView: 'vault',
      category: norm.category,
      currentFolder: null,
      overlay: null,
    });
  }
  if (norm.category !== 'all') {
    return createRootNavEntry();
  }
  return null;
}

function getStorageKey(uid) {
  return `${NAV_STORAGE_PREFIX}${uid || 'anon'}`;
}

export function saveNavRouteToStorage(uid, entry, storageOverride = null) {
  if (!uid) return;
  const payload = JSON.stringify(getPersistedNavEntry(entry));
  const key = getStorageKey(uid);
  try {
    const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.setItem(key, payload);
  } catch {
    // Fallback to sessionStorage if localStorage unavailable
  }
  if (!storageOverride) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(key, payload);
      }
    } catch {
      // Ignore storage quota/privacy errors
    }
  }
}

export function loadNavRouteFromStorage(uid, storageOverride = null) {
  if (!uid) return null;
  const key = getStorageKey(uid);
  let raw = null;
  try {
    const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
    raw = store?.getItem(key) || null;
  } catch {
    raw = null;
  }
  if (!raw && !storageOverride) {
    try {
      raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null;
    } catch {
      raw = null;
    }
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return getPersistedNavEntry(parsed);
  } catch {
    return null;
  }
}

export function buildNavAncestorChain(entry, folders = []) {
  const target = getPersistedNavEntry(entry);
  const chain = [];
  const seen = new Set();
  let cursor = target;
  while (cursor && chain.length < 32) {
    const key = JSON.stringify(cursor);
    if (seen.has(key)) break;
    seen.add(key);
    chain.unshift(cursor);
    const parent = getParentNavEntry(cursor, folders);
    if (!parent) break;
    cursor = getPersistedNavEntry(parent);
  }
  const root = createRootNavEntry();
  if (!chain.length || !isSameNavEntry(chain[0], root)) {
    chain.unshift(root);
  }
  // Remove any accidental adjacent duplicates
  return chain.filter((item, index) => index === 0 || !isSameNavEntry(item, chain[index - 1]));
}

function getHistoryStorageKey(uid) {
  return `${NAV_HISTORY_PREFIX}${uid || 'anon'}`;
}

export function saveNavHistoryToStorage(uid, stack = [], step = 0, storageOverride = null) {
  if (!uid) return;
  const sanitized = (Array.isArray(stack) ? stack : [])
    .slice(0, 40)
    .map((item) => getPersistedNavEntry(item));
  if (!sanitized.length) return;
  const clampedStep = Math.max(0, Math.min(sanitized.length - 1, Number(step) || 0));
  const payload = JSON.stringify({ stack: sanitized, step: clampedStep });
  const key = getHistoryStorageKey(uid);
  try {
    const store = storageOverride || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    store?.setItem(key, payload);
  } catch {
    // Ignore storage errors
  }
  if (!storageOverride) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, payload);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

export function loadNavHistoryFromStorage(uid, storageOverride = null) {
  if (!uid) return null;
  const key = getHistoryStorageKey(uid);
  let raw = null;
  try {
    const store = storageOverride || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
    raw = store?.getItem(key) || null;
  } catch {
    raw = null;
  }
  if (!raw && !storageOverride) {
    try {
      raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      raw = null;
    }
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.stack) || !parsed.stack.length) return null;
    const stack = parsed.stack.map((item) => getPersistedNavEntry(item));
    const step = Math.max(0, Math.min(stack.length - 1, Number(parsed.step) || 0));
    return { stack, step };
  } catch {
    return null;
  }
}

export function resolveStartupNavPlan({
  hash = '',
  historyState = null,
  storedRoute = null,
  storedHistory = null,
  folders = [],
} = {}) {
  const fromHash = parseHashToNavEntry(hash);
  const fromState =
    historyState?.amanAja === true && historyState.entry && typeof historyState.entry === 'object'
      ? getPersistedNavEntry(historyState.entry)
      : null;
  const fromStorage = storedRoute ? getPersistedNavEntry(storedRoute) : null;
  const initial = getPersistedNavEntry(fromHash || fromState || fromStorage || createRootNavEntry());
  const root = createRootNavEntry();

  // Case A: Browser already has our history entries behind this exact step (e.g. same-tab refresh)
  const stateStep =
    historyState?.amanAja === true && typeof historyState.step === 'number' && historyState.step >= 0
      ? historyState.step
      : null;

  if (stateStep !== null && storedHistory?.stack?.length > stateStep) {
    const stackAtStep = getPersistedNavEntry(storedHistory.stack[stateStep]);
    if (isSameNavEntry(stackAtStep, initial)) {
      return {
        mode: 'reuse',
        initial,
        stack: storedHistory.stack.map((item) => getPersistedNavEntry(item)),
        step: stateStep,
        pushedDepth: stateStep,
      };
    }
  }

  // Case B: Browser preserved our history.state with step > 0 and matching entry, even if sessionStorage cleared
  if (stateStep !== null && stateStep > 0 && fromState && isSameNavEntry(fromState, initial)) {
    const chain = buildNavAncestorChain(initial, folders);
    const padded = [...chain];
    while (padded.length < stateStep + 1) {
      padded.unshift(root);
    }
    const finalStack = padded.slice(padded.length - (stateStep + 1));
    finalStack[stateStep] = initial;
    return {
      mode: 'reuse',
      initial,
      stack: finalStack,
      step: stateStep,
      pushedDepth: stateStep,
    };
  }

  // Case C: Already on root with no parent needed
  if (isSameNavEntry(initial, root)) {
    return {
      mode: 'root',
      initial: root,
      stack: [root],
      step: 0,
      pushedDepth: 0,
    };
  }

  // Case D: Direct open / hard reload / new tab on a sub-page with no browser history below it.
  // Reuse saved full nested stack when its entry matches initial (preserves parent folders before Firestore loads).
  let seedStack = null;
  if (storedHistory?.stack?.length) {
    const savedAtCurrent = storedHistory.stack[storedHistory.step];
    if (savedAtCurrent && isSameNavEntry(getPersistedNavEntry(savedAtCurrent), initial)) {
      seedStack = storedHistory.stack
        .slice(0, storedHistory.step + 1)
        .map((item) => getPersistedNavEntry(item));
    } else {
      let matchIdx = -1;
      for (let i = storedHistory.stack.length - 1; i >= 0; i--) {
        if (isSameNavEntry(getPersistedNavEntry(storedHistory.stack[i]), initial)) {
          matchIdx = i;
          break;
        }
      }
      if (matchIdx >= 0) {
        seedStack = storedHistory.stack
          .slice(0, matchIdx + 1)
          .map((item) => getPersistedNavEntry(item));
      }
    }
  }
  if (!seedStack || seedStack.length < 2 || !isSameNavEntry(seedStack[0], root)) {
    seedStack = buildNavAncestorChain(initial, folders);
  }
  // Remove any accidental adjacent duplicates
  seedStack = seedStack.filter((item, idx) => idx === 0 || !isSameNavEntry(item, seedStack[idx - 1]));

  return {
    mode: seedStack.length > 1 ? 'seed' : 'root',
    initial,
    stack: seedStack,
    step: seedStack.length - 1,
    pushedDepth: seedStack.length - 1,
  };
}

export function clearNavRouteStorage(uid, storageOverride = null) {
  if (!uid) return;
  const routeKey = getStorageKey(uid);
  const historyKey = getHistoryStorageKey(uid);
  try {
    const store = storageOverride || (typeof localStorage !== 'undefined' ? localStorage : null);
    store?.removeItem(routeKey);
    store?.removeItem(historyKey);
  } catch {
    // Ignore errors
  }
  if (!storageOverride) {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(routeKey);
        sessionStorage.removeItem(historyKey);
      }
    } catch {
      // Ignore errors
    }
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

const GENERIC_MOBILE_FILE_NAME_RE = /^(image|img|photo|picture|pic|video|vid|movie|file|document|doc|download|untitled|blob|media)(\s*[-_()]*\d*)?(\.[a-z0-9]{1,6})?$/i;

function isAmbiguousFileMetadata(file) {
  const name = String(file?.name || '').trim();
  const size = Number(file?.size || 0);
  const lastModified = Number(file?.lastModified || 0);
  if (!name || !Number.isFinite(size) || size <= 0) return true;
  if (GENERIC_MOBILE_FILE_NAME_RE.test(name) && (!Number.isFinite(lastModified) || lastModified <= 0)) {
    return true;
  }
  return false;
}

export function extractFileList(rawFiles) {
  if (!rawFiles) return [];
  const out = [];
  const len = Number(rawFiles.length || 0);
  if (len > 0) {
    for (let i = 0; i < len; i++) {
      const f = rawFiles[i];
      if (f) out.push(f);
    }
    return out;
  }
  if (typeof rawFiles[Symbol.iterator] === 'function') {
    for (const f of rawFiles) {
      if (f) out.push(f);
    }
  }
  return out;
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
    const source = q.file || q;
    if (isAmbiguousFileMetadata(source)) continue;
    activeQueueKeys.add(fileIdentityKey(source, targetFolderId));
    const qName = String(q.name || '').trim();
    const qSize = Number(q.size || 0);
    if (qName && qSize > 0 && !GENERIC_MOBILE_FILE_NAME_RE.test(qName)) {
      activeQueueNameSize.add(`${targetFolderId || 'root'}::${qName}::${qSize}`);
    }
  }

  const vaultNameSize = new Set();
  for (const item of existingVaultItems) {
    if (!item) continue;
    if ((item.folderId || null) !== targetFolderId) continue;
    const iName = String(item.name || '').trim();
    const iSize = Number(item.size || 0);
    if (!iName || iSize <= 0 || GENERIC_MOBILE_FILE_NAME_RE.test(iName)) continue;
    vaultNameSize.add(`${targetFolderId || 'root'}::${iName}::${iSize}`);
  }

  const seenRefs = new Set();
  const accepted = [];
  let skippedDuplicate = 0;

  for (const file of extractFileList(rawFiles)) {
    if (!file) continue;
    // Skip accidental duplicate reference to the exact same File instance in one call.
    if (typeof file === 'object' && seenRefs.has(file)) {
      skippedDuplicate++;
      continue;
    }

    const ambiguous = isAmbiguousFileMetadata(file);
    const fName = String(file.name || '').trim();
    const fSize = Number(file.size || 0);
    const isGenericName = GENERIC_MOBILE_FILE_NAME_RE.test(fName);

    if (!ambiguous) {
      const key = fileIdentityKey(file, targetFolderId);
      const nameSizeKey = `${targetFolderId || 'root'}::${fName}::${fSize}`;
      const matchesExistingQueue = activeQueueKeys.has(key) || (!isGenericName && activeQueueNameSize.has(nameSizeKey));
      const matchesVault = !isGenericName && vaultNameSize.has(nameSizeKey);

      if (matchesExistingQueue || matchesVault) {
        skippedDuplicate++;
        continue;
      }
    }

    if (typeof file === 'object') seenRefs.add(file);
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
