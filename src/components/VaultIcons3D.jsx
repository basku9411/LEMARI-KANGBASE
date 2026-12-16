import React, { useId } from 'react';

export function resolveIconKind({ category, mimeType, name, type }) {
  if (type === 'folder') return 'folder';
  const mime = String(mimeType || '').toLowerCase();
  const lowerName = String(name || '').toLowerCase();
  if (category === 'photo' || mime.startsWith('image/')) return 'photo';
  if (category === 'video' || mime.startsWith('video/')) return 'video';
  if (category === 'identity') return 'identity';
  if (category === 'link') return 'link';
  if (category === 'note') return 'note';
  if (mime === 'application/pdf' || lowerName.endsWith('.pdf')) return 'pdf';
  if (category === 'document' || mime.includes('pdf') || mime.includes('word') || mime.includes('document') || mime.includes('sheet') || mime.includes('text')) return 'document';
  return category || 'document';
}

export function Vault3DIcon({ kind = 'document', size = 44, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const id = (suffix) => `v3d-${kind}-${uid}-${suffix}`;

  if (kind === 'folder') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-folder ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('back')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9b938" />
            <stop offset="100%" stopColor="#d97d10" />
          </linearGradient>
          <linearGradient id={id('paper')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#eef2ff" />
          </linearGradient>
          <linearGradient id={id('front')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ffe27a" />
            <stop offset="48%" stopColor="#ffbf3c" />
            <stop offset="100%" stopColor="#e58812" />
          </linearGradient>
          <linearGradient id={id('shine')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#b46308" floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="22" ry="4" fill="#8b5a0b" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <path d="M8 17c0-3.3 2.7-6 6-6h12.2c2 0 3.8 1 4.9 2.6l2.1 3.1c.6.8 1.5 1.3 2.5 1.3H50c3.3 0 6 2.7 6 6v22c0 3.3-2.7 6-6 6H14c-3.3 0-6-2.7-6-6V17z" fill={`url(#${id('back')})`} />
          <rect x="13" y="18" width="38" height="16" rx="3.5" fill={`url(#${id('paper')})`} />
          <rect x="18" y="21.5" width="18" height="2.4" rx="1.2" fill="#d9e0f2" />
          <path d="M7 26.5c0-2.8 2.2-5 5-5h40c2.8 0 5 2.2 5 5l-2 20.5c-.3 3.1-2.9 5.5-6 5.5H15c-3.1 0-5.7-2.4-6-5.5L7 26.5z" fill={`url(#${id('front')})`} />
          <path d="M12 22.5h40c2.1 0 3.8 1.4 4.2 3.3-.6-1.1-1.9-1.8-3.4-1.8H11.2c-1.5 0-2.8.7-3.4 1.8.4-1.9 2.1-3.3 4.2-3.3z" fill={`url(#${id('shine')})`} />
          <rect x="24" y="34" width="16" height="4" rx="2" fill="#ffffff" opacity="0.38" />
        </g>
      </svg>
    );
  }

  if (kind === 'photo') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-photo ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('back')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff94c2" />
            <stop offset="100%" stopColor="#c72870" />
          </linearGradient>
          <linearGradient id={id('card')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff7bb4" />
            <stop offset="55%" stopColor="#ea3e88" />
            <stop offset="100%" stopColor="#b81e63" />
          </linearGradient>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff3f8" />
            <stop offset="100%" stopColor="#ffd3e7" />
          </linearGradient>
          <linearGradient id={id('hill')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff62a3" />
            <stop offset="100%" stopColor="#9d1b58" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#9d174d" floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="21" ry="3.8" fill="#9d174d" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="13" y="9" width="40" height="40" rx="11" transform="rotate(-7 33 29)" fill={`url(#${id('back')})`} opacity="0.55" />
          <rect x="10" y="12" width="44" height="41" rx="12" fill={`url(#${id('card')})`} />
          <rect x="14.5" y="16.5" width="35" height="27" rx="7.5" fill={`url(#${id('sky')})`} />
          <circle cx="24" cy="24.5" r="4" fill="#ffb347" />
          <path d="M14.5 39l9.5-9.5c1-1 2.6-1 3.6 0l5.4 5.4 4.2-4.2c1-1 2.6-1 3.6 0l8.7 8.3v2.5c0 1.4-1.1 2.5-2.5 2.5h-30c-1.4 0-2.5-1.1-2.5-2.5V39z" fill={`url(#${id('hill')})`} />
          <path d="M15 13.5h34c3.5 0 6.5 1.8 7.8 4.4-1.6-1.5-3.8-2.4-6.3-2.4H13.5c-2.5 0-4.7.9-6.3 2.4 1.3-2.6 4.3-4.4 7.8-4.4z" fill="#ffffff" opacity="0.45" />
        </g>
      </svg>
    );
  }

  if (kind === 'video') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-video ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('body')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b183ff" />
            <stop offset="50%" stopColor="#7f47f0" />
            <stop offset="100%" stopColor="#5120bd" />
          </linearGradient>
          <linearGradient id={id('top')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d2b8ff" />
            <stop offset="100%" stopColor="#8d58f5" />
          </linearGradient>
          <linearGradient id={id('play')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e5dbff" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#4c1d95" floodOpacity="0.3" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="22" ry="3.8" fill="#4c1d95" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="8" y="13" width="48" height="39" rx="12" fill={`url(#${id('body')})`} />
          <path d="M8 21c0-4.4 3.6-8 8-8h32c4.4 0 8 3.6 8 8v3H8v-3z" fill={`url(#${id('top')})`} />
          <path d="M16 13l5 11h5l-5-11h-5zm13 0l5 11h5l-5-11h-5zm13 0l5 11h5l-5-11h-5z" fill="#ffffff" opacity="0.32" />
          <circle cx="32" cy="38" r="10.5" fill="#3a168d" opacity="0.28" />
          <path d="M27.5 31.2c0-1.6 1.7-2.6 3.1-1.8l10.2 5.8c1.4.8 1.4 2.8 0 3.6l-10.2 5.8c-1.4.8-3.1-.2-3.1-1.8V31.2z" fill={`url(#${id('play')})`} />
        </g>
      </svg>
    );
  }

  if (kind === 'document' || kind === 'pdf') {
    const isPdf = kind === 'pdf';
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-document ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('back')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#ff8b8b' : '#7cb0ff'} />
            <stop offset="100%" stopColor={isPdf ? '#c8283b' : '#2653c8'} />
          </linearGradient>
          <linearGradient id={id('page')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#ff6b7b' : '#639dff'} />
            <stop offset="60%" stopColor={isPdf ? '#e33249' : '#3a6fe8'} />
            <stop offset="100%" stopColor={isPdf ? '#b01c31' : '#244cb8'} />
          </linearGradient>
          <linearGradient id={id('fold')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor={isPdf ? '#ffd4da' : '#cfe2ff'} />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor={isPdf ? '#991b1b' : '#1e3a8a'} floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="20" ry="3.8" fill={isPdf ? '#991b1b' : '#1e3a8a'} opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="16" y="8" width="35" height="43" rx="8" fill={`url(#${id('back')})`} opacity="0.55" />
          <path d="M12 16c0-3.9 3.1-7 7-7h20.5L51 20.5V47c0 3.9-3.1 7-7 7H19c-3.9 0-7-3.1-7-7V16z" fill={`url(#${id('page')})`} />
          <path d="M39.5 9v7.5c0 2.2 1.8 4 4 4H51L39.5 9z" fill={`url(#${id('fold')})`} />
          <rect x="19" y="25" width="20" height="3.6" rx="1.8" fill="#ffffff" opacity="0.92" />
          <rect x="19" y="32" width="25" height="3.4" rx="1.7" fill="#ffffff" opacity="0.72" />
          <rect x="19" y="39" width="16" height="3.4" rx="1.7" fill="#ffffff" opacity="0.72" />
          {isPdf && (
            <>
              <rect x="33" y="42" width="15" height="8" rx="3" fill="#ffffff" opacity="0.95" />
              <text x="40.5" y="47.7" textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#c8283b" fontFamily="sans-serif">PDF</text>
            </>
          )}
        </g>
      </svg>
    );
  }

  if (kind === 'identity') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-identity ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('card')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffd15c" />
            <stop offset="55%" stopColor="#f59f16" />
            <stop offset="100%" stopColor="#c76d06" />
          </linearGradient>
          <linearGradient id={id('badge')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff9eb" />
            <stop offset="100%" stopColor="#ffe1a3" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#92400e" floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="55" rx="23" ry="3.8" fill="#92400e" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="7" y="14" width="50" height="36" rx="10" fill={`url(#${id('card')})`} />
          <path d="M17 15.5h30c4 0 7.4 1.6 8.8 4-1.8-1.4-4.2-2.2-7-2.2H15.2c-2.8 0-5.2.8-7 2.2 1.4-2.4 4.8-4 8.8-4z" fill="#ffffff" opacity="0.5" />
          <rect x="13" y="22" width="16" height="20" rx="5" fill={`url(#${id('badge')})`} />
          <circle cx="21" cy="29" r="3.4" fill="#d97706" />
          <path d="M15.8 39c.6-2.7 2.6-4.2 5.2-4.2s4.6 1.5 5.2 4.2" fill="#d97706" />
          <rect x="34" y="24" width="16" height="3.6" rx="1.8" fill="#ffffff" opacity="0.92" />
          <rect x="34" y="30.5" width="13" height="3" rx="1.5" fill="#ffffff" opacity="0.72" />
          <rect x="34" y="36.5" width="9" height="3" rx="1.5" fill="#ffffff" opacity="0.6" />
        </g>
      </svg>
    );
  }

  if (kind === 'link') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-link ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('tile')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#46e5b8" />
            <stop offset="55%" stopColor="#14b88a" />
            <stop offset="100%" stopColor="#097d5e" />
          </linearGradient>
          <linearGradient id={id('chain')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d1fae5" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#065f46" floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="21" ry="3.8" fill="#065f46" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="10" y="10" width="44" height="44" rx="14" fill={`url(#${id('tile')})`} />
          <path d="M18 11.5h28c4 0 7.2 1.8 8.6 4.4-1.8-1.5-4.1-2.4-6.8-2.4H16.2c-2.7 0-5 .9-6.8 2.4 1.4-2.6 4.6-4.4 8.6-4.4z" fill="#ffffff" opacity="0.45" />
          <g transform="rotate(-40 32 32)">
            <rect x="15" y="25" width="18" height="14" rx="7" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="4.6" />
            <rect x="31" y="25" width="18" height="14" rx="7" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="4.6" />
            <rect x="26.5" y="29.8" width="11" height="4.4" rx="2.2" fill="#ffffff" />
          </g>
        </g>
      </svg>
    );
  }

  if (kind === 'note') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-note ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('pad')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffb36b" />
            <stop offset="55%" stopColor="#f97c29" />
            <stop offset="100%" stopColor="#cf4c0a" />
          </linearGradient>
          <linearGradient id={id('curl')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff4eb" />
            <stop offset="100%" stopColor="#ffd2b3" />
          </linearGradient>
          <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#9a3412" floodOpacity="0.28" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="21" ry="3.8" fill="#9a3412" opacity="0.16" />
        <g filter={`url(#${id('shadow')})`}>
          <path d="M11 16c0-3.9 3.1-7 7-7h28c3.9 0 7 3.1 7 7v24.5L39.5 54H18c-3.9 0-7-3.1-7-7V16z" fill={`url(#${id('pad')})`} />
          <path d="M11 16c0-3.9 3.1-7 7-7h28c3.9 0 7 3.1 7 7v2.5H11V16z" fill="#ffffff" opacity="0.26" />
          <path d="M39.5 54V44.5c0-2.2 1.8-4 4-4H53L39.5 54z" fill={`url(#${id('curl')})`} />
          <rect x="19" y="23" width="24" height="3.6" rx="1.8" fill="#ffffff" opacity="0.92" />
          <rect x="19" y="30.5" width="24" height="3.4" rx="1.7" fill="#ffffff" opacity="0.74" />
          <rect x="19" y="38" width="15" height="3.4" rx="1.7" fill="#ffffff" opacity="0.74" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-all ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id('box')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8577ff" />
          <stop offset="55%" stopColor="#5640eb" />
          <stop offset="100%" stopColor="#3421b0" />
        </linearGradient>
        <filter id={id('shadow')} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.5" floodColor="#312e81" floodOpacity="0.28" />
        </filter>
      </defs>
      <ellipse cx="32" cy="56" rx="21" ry="3.8" fill="#312e81" opacity="0.16" />
      <g filter={`url(#${id('shadow')})`}>
        <rect x="10" y="10" width="44" height="44" rx="14" fill={`url(#${id('box')})`} />
        <rect x="21" y="25" width="22" height="17" rx="5" fill="#ffffff" opacity="0.95" />
        <path d="M26 25v-3.5a6 6 0 0 1 12 0V25" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="32" cy="33.5" r="2.5" fill="#5038ef" />
      </g>
    </svg>
  );
}
