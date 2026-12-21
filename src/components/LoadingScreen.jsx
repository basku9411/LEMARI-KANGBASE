import React from 'react';

const GREETING_STORAGE_KEY = 'aman-aja-greeting-name';
const GENERIC_NAMES = new Set(['pemilik aman aja', 'pemilik aplikasi', 'akun saya', 'admin', 'user', 'pengguna']);
const HONORIFIC_PREFIXES = ['kang', 'mbak', 'bang', 'mas', 'kak', 'pak', 'ibu', 'bu', 'om'];

function capitalizeWord(word) {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

function formatNameFromEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const local = email.split('@')[0] || '';
  const cleaned = local
    .replace(/\d+/g, ' ')
    .replace(/[._+-]+/g, ' ')
    .trim();
  if (!cleaned) return '';

  const rawParts = cleaned.split(/\s+/).filter(Boolean);
  if (!rawParts.length) return '';

  // Handle single glued Indonesian handles like "kangbas" -> "Kang Bas"
  if (rawParts.length === 1) {
    const token = rawParts[0].toLowerCase();
    for (const prefix of HONORIFIC_PREFIXES) {
      if (token.startsWith(prefix) && token.length >= prefix.length + 2) {
        const rest = token.slice(prefix.length);
        return `${capitalizeWord(prefix)} ${capitalizeWord(rest)}`;
      }
    }
    return capitalizeWord(rawParts[0]).slice(0, 18);
  }

  // Prefer short honorific + name ("Kang Bas", "Mas Fahmi"), otherwise first name ("Fahmi")
  if (HONORIFIC_PREFIXES.includes(rawParts[0].toLowerCase())) {
    return `${capitalizeWord(rawParts[0])} ${capitalizeWord(rawParts[1])}`.slice(0, 24);
  }
  return capitalizeWord(rawParts[0]).slice(0, 18);
}

function formatDisplayName(rawName) {
  const trimmed = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  if (GENERIC_NAMES.has(trimmed.toLowerCase())) return '';
  const parts = trimmed.split(' ').filter(Boolean);
  if (!parts.length) return '';
  if (parts.length >= 2 && HONORIFIC_PREFIXES.includes(parts[0].toLowerCase())) {
    return `${capitalizeWord(parts[0])} ${capitalizeWord(parts[1])}`.slice(0, 24);
  }
  return capitalizeWord(parts[0]).slice(0, 18);
}

export function resolveGreetingName({ profile = null, user = null, cachedName = '' } = {}) {
  const fromProfile = formatDisplayName(profile?.displayName || profile?.name || '');
  if (fromProfile) return fromProfile;

  const fromAuth = formatDisplayName(user?.displayName || '');
  if (fromAuth) return fromAuth;

  const fromEmail = formatNameFromEmail(user?.email || '');
  if (fromEmail) return fromEmail;

  const fromCache = formatDisplayName(cachedName || '');
  if (fromCache) return fromCache;

  return '';
}

export function loadCachedGreetingName() {
  try {
    return localStorage.getItem(GREETING_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCachedGreetingName(name) {
  if (!name) return;
  try {
    localStorage.setItem(GREETING_STORAGE_KEY, String(name).slice(0, 24));
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function clearCachedGreetingName() {
  try {
    localStorage.removeItem(GREETING_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function MascotSticker() {
  return (
    <div className="loading-sticker-wrap" aria-hidden="true">
      <div className="loading-sticker-glow" />
      <svg className="loading-sticker-svg" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ls-shield-body" x1="36" y1="24" x2="144" y2="156" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9b8cff" />
            <stop offset="48%" stopColor="#6348f5" />
            <stop offset="100%" stopColor="#3b23ad" />
          </linearGradient>
          <linearGradient id="ls-shield-rim" x1="40" y1="22" x2="140" y2="148" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="45%" stopColor="#d4ccff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#26137a" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="ls-crown" x1="72" y1="10" x2="108" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffe875" />
            <stop offset="55%" stopColor="#ffb72b" />
            <stop offset="100%" stopColor="#e67700" />
          </linearGradient>
          <linearGradient id="ls-hand" x1="128" y1="62" x2="162" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffe39f" />
            <stop offset="100%" stopColor="#f5b041" />
          </linearGradient>
          <radialGradient id="ls-gloss" cx="0.32" cy="0.24" r="0.62">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ground soft shadow */}
        <ellipse className="loading-sticker-shadow" cx="90" cy="162" rx="44" ry="8" fill="#1e1b4b" fillOpacity="0.28" />

        {/* Sparkle stickers */}
        <g className="loading-sparkle is-s1">
          <path d="M28 48 L31 39 L34 48 L43 51 L34 54 L31 63 L28 54 L19 51 Z" fill="#ffd43b" />
        </g>
        <g className="loading-sparkle is-s2">
          <path d="M148 34 L150 28 L152 34 L158 36 L152 38 L150 44 L148 38 L142 36 Z" fill="#63e6be" />
        </g>
        <g className="loading-sparkle is-s3">
          <circle cx="34" cy="116" r="5" fill="#ff87c3" />
          <circle cx="152" cy="126" r="4" fill="#74c0fc" />
        </g>

        {/* Main bouncing mascot group */}
        <g className="loading-mascot-body">
          {/* Waving hand sticker */}
          <g className="loading-mascot-hand">
            <path d="M132 88 C140 80 144 68 148 64 C152 61 157 65 154 71 C159 68 164 72 160 79 C163 80 165 86 159 92 C154 98 145 103 136 99 Z" fill="url(#ls-hand)" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M145 77 L149 71" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.55" />
            <path d="M150 82 L155 76" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.55" />
          </g>

          {/* White sticker outline around shield */}
          <path d="M90 22 C110 34 128 36 138 38 C139 76 135 124 90 146 C45 124 41 76 42 38 C52 36 70 34 90 22 Z" fill="url(#ls-shield-body)" stroke="#ffffff" strokeWidth="6" strokeLinejoin="round" />
          <path d="M90 26 C108 37 124 39 133 41 C134 75 130 119 90 140 C50 119 46 75 47 41 C56 39 72 37 90 26 Z" fill="url(#ls-gloss)" stroke="url(#ls-shield-rim)" strokeWidth="2" />

          {/* Tiny golden crown sticker */}
          <path d="M68 33 L73 16 L85 26 L90 12 L95 26 L107 16 L112 33 Z" fill="url(#ls-crown)" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="90" cy="11" r="3" fill="#fff3bf" />

          {/* Cute face */}
          <ellipse cx="73" cy="78" rx="6.5" ry="7.8" fill="#1b1448" />
          <ellipse cx="107" cy="78" rx="6.5" ry="7.8" fill="#1b1448" />
          <circle cx="71" cy="75" r="2.6" fill="#ffffff" />
          <circle cx="105" cy="75" r="2.6" fill="#ffffff" />
          <ellipse cx="63" cy="90" rx="6.5" ry="4" fill="#ff7eb6" fillOpacity="0.65" />
          <ellipse cx="117" cy="90" rx="6.5" ry="4" fill="#ff7eb6" fillOpacity="0.65" />
          <path d="M78 93 C84 102 96 102 102 93" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" fill="none" />

          {/* Mini padlock belly badge */}
          <rect x="79" y="112" width="22" height="16" rx="5" fill="#ffd43b" stroke="#ffffff" strokeWidth="2.5" />
          <path d="M84 112 V108 A6 6 0 0 1 96 108 V112" stroke="#ffffff" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="90" cy="120" r="2.5" fill="#92400e" />
        </g>
      </svg>
    </div>
  );
}

export function LoadingScreen({ name = '', subtitle = 'Brankas pribadi kamu lagi disiapin...' }) {
  const cleanName = String(name || '').trim();
  const title = cleanName ? `Tunggu ya, ${cleanName}!` : 'Tunggu ya!';
  return (
    <main className="auth-wrap loading-screen-wrap">
      <section className="auth-card status-card loading-screen-card" role="status" aria-live="polite">
        <MascotSticker />
        <span className="loading-greeting-pill">AMAN AJA</span>
        <h2 className="loading-greeting-title">{title}</h2>
        <p className="muted loading-greeting-sub">{subtitle}</p>
        <div className="loading-shimmer-track" aria-hidden="true">
          <div className="loading-shimmer-bar" />
        </div>
        <div className="loading-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </section>
    </main>
  );
}
