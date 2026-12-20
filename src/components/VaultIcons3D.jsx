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
  if (
    category === 'document' ||
    mime.includes('pdf') ||
    mime.includes('word') ||
    mime.includes('document') ||
    mime.includes('sheet') ||
    mime.includes('text')
  ) {
    return 'document';
  }
  return category || 'document';
}

export function Vault3DIcon({ kind = 'document', size = 64, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const id = (suffix) => `v3d-${kind}-${uid}-${suffix}`;

  if (kind === 'folder') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-folder ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('side')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id={id('back')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#fcd34d" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={id('paper1')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id={id('paper2')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e2e8f0" />
          </linearGradient>
          <linearGradient id={id('front')} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0%" stopColor="#fff09a" />
            <stop offset="28%" stopColor="#ffcf40" />
            <stop offset="72%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={id('glow')} cx="30%" cy="22%" r="65%">
            <stop offset="0%" stopColor="#fffbeb" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#78350f" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="25" ry="4" fill="#78350f" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <path d="M5 17c0-4 3.2-7 7-7h12.8c2.2 0 4.3 1.1 5.5 3l2 3.1c.6.9 1.6 1.4 2.7 1.4H52c3.8 0 7 3.2 7 7v23c0 4-3.2 7-7 7H12c-3.8 0-7-3-7-7V17z" fill={`url(#${id('back')})`} />
          <path d="M5 47.5v3c0 4 3.2 7 7 7h40c3.8 0 7-3 7-7v-3c0 3.8-3.2 7-7 7H12c-3.8 0-7-3.2-7-7z" fill={`url(#${id('side')})`} />
          <rect x="11" y="16" width="42" height="19" rx="4" transform="rotate(-1.5 32 25)" fill={`url(#${id('paper1')})`} />
          <rect x="9.5" y="18.5" width="45" height="20" rx="4" fill={`url(#${id('paper2')})`} />
          <rect x="15" y="22" width="18" height="2.6" rx="1.3" fill="#cbd5e1" />
          <rect x="15" y="26.5" width="28" height="2.2" rx="1.1" fill="#e2e8f0" />
          <path d="M3.5 27.5c0-3.3 2.7-6 6-6h45c3.3 0 6 2.7 6 6l-2.4 21.8c-.4 3.8-3.6 6.7-7.4 6.7H13.3c-3.8 0-7-2.9-7.4-6.7L3.5 27.5z" fill={`url(#${id('front')})`} />
          <path d="M3.5 27.5c0-3.3 2.7-6 6-6h45c3.3 0 6 2.7 6 6l-2.4 21.8c-.4 3.8-3.6 6.7-7.4 6.7H13.3c-3.8 0-7-2.9-7.4-6.7L3.5 27.5z" fill={`url(#${id('glow')})`} />
          <path d="M9.5 22.8h45c2.5 0 4.5 1.8 4.8 4.2-.8-1.4-2.3-2.3-4.1-2.3H8.8c-1.8 0-3.3.9-4.1 2.3.3-2.4 2.3-4.2 4.8-4.2z" fill={`url(#${id('gloss')})`} />
          <path d="M6.5 47.8l.4 2.1c.5 3.4 3.4 6.1 6.9 6.1h36.4c3.5 0 6.4-2.7 6.9-6.1l.4-2.1c-.9 2.9-3.6 5-6.8 5H13.3c-3.2 0-5.9-2.1-6.8-5z" fill="#b45309" opacity="0.45" />
          <rect x="23" y="36" width="18" height="4.2" rx="2.1" fill="#ffffff" opacity="0.45" />
          <rect x="23" y="37.4" width="18" height="2.8" rx="1.4" fill="#d97706" opacity="0.16" />
        </g>
      </svg>
    );
  }

  if (kind === 'photo') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-photo ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('back')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f9a8d4" />
            <stop offset="55%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#9d174d" />
          </linearGradient>
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#be185d" />
            <stop offset="100%" stopColor="#701a42" />
          </linearGradient>
          <linearGradient id={id('card')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ff9bd0" />
            <stop offset="35%" stopColor="#f43f91" />
            <stop offset="80%" stopColor="#db2777" />
            <stop offset="100%" stopColor="#9d174d" />
          </linearGradient>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff8fb" />
            <stop offset="65%" stopColor="#ffe0ee" />
            <stop offset="100%" stopColor="#fbcfe8" />
          </linearGradient>
          <radialGradient id={id('sun')} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#f97316" />
          </radialGradient>
          <linearGradient id={id('hill1')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#be185d" />
          </linearGradient>
          <linearGradient id={id('hill2')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#831843" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#831843" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="23" ry="3.8" fill="#831843" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="8" y="6" width="44" height="44" rx="12" transform="rotate(-8 30 28)" fill={`url(#${id('back')})`} opacity="0.72" />
          <rect x="7" y="13" width="50" height="44" rx="13" fill={`url(#${id('depth')})`} />
          <rect x="7" y="10" width="50" height="43" rx="13" fill={`url(#${id('card')})`} />
          <rect x="11.5" y="14.5" width="41" height="30.5" rx="8.5" fill={`url(#${id('sky')})`} />
          <rect x="11.5" y="14.5" width="41" height="30.5" rx="8.5" fill="none" stroke="#9d174d" strokeOpacity="0.16" strokeWidth="1" />
          <circle cx="22.5" cy="24" r="5" fill={`url(#${id('sun')})`} />
          <circle cx="21" cy="22.2" r="1.6" fill="#ffffff" opacity="0.7" />
          <path d="M11.5 39.5l10.5-10.8c1.4-1.4 3.6-1.4 5 0l6.2 6.4 5.1-5.2c1.4-1.4 3.6-1.4 5 0l9.2 9.4V42c0 1.7-1.3 3-3 3h-35c-1.7 0-3-1.3-3-3v-2.5z" fill={`url(#${id('hill1')})`} />
          <path d="M23.5 45l14.8-14.2c1.4-1.3 3.5-1.3 4.9 0l9.3 9V42c0 1.7-1.3 3-3 3h-26z" fill={`url(#${id('hill2')})`} />
          <path d="M18 11.4h28c4.2 0 7.7 2.2 9.1 5.4-2-1.9-4.7-3-7.7-3H16.6c-3 0-5.7 1.1-7.7 3 1.4-3.2 4.9-5.4 9.1-5.4z" fill={`url(#${id('gloss')})`} />
        </g>
      </svg>
    );
  }

  if (kind === 'video') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-video ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5b21b6" />
            <stop offset="100%" stopColor="#3b0764" />
          </linearGradient>
          <linearGradient id={id('body')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#c4b5fd" />
            <stop offset="28%" stopColor="#8b5cf6" />
            <stop offset="72%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <linearGradient id={id('top')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ddd6fe" />
            <stop offset="50%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <radialGradient id={id('lens')} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#4c1d95" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2e1065" stopOpacity="0.52" />
          </radialGradient>
          <linearGradient id={id('play')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#ddd6fe" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#3b0764" floodOpacity="0.4" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="25" ry="4" fill="#3b0764" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="4.5" y="13.5" width="55" height="43" rx="13" fill={`url(#${id('depth')})`} />
          <rect x="4.5" y="9.5" width="55" height="43" rx="13" fill={`url(#${id('body')})`} />
          <path d="M4.5 19.5c0-5.5 4.5-10 10-10h35c5.5 0 10 4.5 10 10v3.5h-55v-3.5z" fill={`url(#${id('top')})`} />
          <path d="M13 9.5l5.5 13.5h6L19 9.5h-6zm15 0l5.5 13.5h6L34 9.5h-6zm15 0l5.5 13.5h6L49 9.5h-6z" fill="#ffffff" opacity="0.4" />
          <rect x="4.5" y="22.5" width="55" height="2" fill="#4c1d95" opacity="0.25" />
          <circle cx="32" cy="37.5" r="12" fill={`url(#${id('lens')})`} />
          <circle cx="32" cy="37.5" r="11.2" fill="none" stroke="#ffffff" strokeOpacity="0.22" strokeWidth="1" />
          <path d="M27.6 30.2c0-1.8 1.9-2.8 3.4-1.9l11.2 6.6c1.5.9 1.5 3.1 0 4l-11.2 6.6c-1.5.9-3.4-.2-3.4-1.9V30.2z" fill={`url(#${id('play')})`} />
          <path d="M14.5 10.9h35c4.3 0 7.9 2.6 9.3 6.3-2-2.2-5-3.6-8.4-3.6H13.6c-3.4 0-6.4 1.4-8.4 3.6 1.4-3.7 5-6.3 9.3-6.3z" fill={`url(#${id('gloss')})`} />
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
            <stop offset="0%" stopColor={isPdf ? '#fda4af' : '#93c5fd'} />
            <stop offset="100%" stopColor={isPdf ? '#9f1239' : '#1e40af'} />
          </linearGradient>
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#be123c' : '#1d4ed8'} />
            <stop offset="100%" stopColor={isPdf ? '#881337' : '#1e3a8a'} />
          </linearGradient>
          <linearGradient id={id('page')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#ff8fa3' : '#7cb6ff'} />
            <stop offset="40%" stopColor={isPdf ? '#f43f5e' : '#3b82f6'} />
            <stop offset="100%" stopColor={isPdf ? '#be123c' : '#1d4ed8'} />
          </linearGradient>
          <linearGradient id={id('fold')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor={isPdf ? '#fecdd3' : '#bfdbfe'} />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor={isPdf ? '#881337' : '#1e3a8a'} floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="22" ry="3.8" fill={isPdf ? '#881337' : '#1e3a8a'} opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="16" y="5" width="38" height="46" rx="9" transform="rotate(6 35 28)" fill={`url(#${id('back')})`} opacity="0.7" />
          <path d="M9.5 16c0-4.4 3.6-8 8-8h21.8L52 20.8V49c0 4.4-3.6 8-8 8H17.5c-4.4 0-8-3.6-8-8V16z" fill={`url(#${id('depth')})`} />
          <path d="M9.5 13.5c0-4.4 3.6-8 8-8h21.8L52 18.3v28.2c0 4.4-3.6 8-8 8H17.5c-4.4 0-8-3.6-8-8v-33z" fill={`url(#${id('page')})`} />
          <path d="M39.3 5.5v8.8c0 2.2 1.8 4 4 4H52L39.3 5.5z" fill={`url(#${id('fold')})`} />
          <path d="M39.3 14.3L52 18.3v3l-12.7-4v-3z" fill={isPdf ? '#881337' : '#1e3a8a'} opacity="0.2" />
          <path d="M17.5 6.8h20.5v3.2H17c-3.1 0-5.7 1.7-6.9 4.2.5-4.2 3.6-7.4 7.4-7.4z" fill={`url(#${id('gloss')})`} />
          <rect x="17" y="23.5" width="21" height="4" rx="2" fill="#ffffff" opacity="0.95" />
          <rect x="17" y="31.5" width="27.5" height="3.8" rx="1.9" fill="#ffffff" opacity="0.78" />
          <rect x="17" y="39.2" width="18" height="3.8" rx="1.9" fill="#ffffff" opacity="0.75" />
          {isPdf && (
            <>
              <rect x="30" y="42" width="18.5" height="9.2" rx="3.4" fill="#ffffff" opacity="0.98" />
              <text x="39.25" y="48.5" textAnchor="middle" fontSize="6.4" fontWeight="900" fill="#be123c" fontFamily="sans-serif">PDF</text>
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
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id={id('card')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="32%" stopColor="#fbbf24" />
            <stop offset="76%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id={id('badge')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#78350f" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="57.5" rx="26" ry="4" fill="#78350f" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="4" y="15.5" width="56" height="39" rx="11" fill={`url(#${id('depth')})`} />
          <rect x="4" y="12" width="56" height="38" rx="11" fill={`url(#${id('card')})`} />
          <path d="M15 13.4h34c4.5 0 8.3 2 9.8 5-2.1-1.9-5-3-8.3-3H13.5c-3.3 0-6.2 1.1-8.3 3 1.5-3 5.3-5 9.8-5z" fill={`url(#${id('gloss')})`} />
          <rect x="10.5" y="20.5" width="18.5" height="22" rx="5.5" fill={`url(#${id('badge')})`} />
          <circle cx="19.75" cy="28" r="3.9" fill="#d97706" />
          <path d="M13.8 39c.8-3.1 3-4.7 5.95-4.7s5.15 1.6 5.95 4.7" fill="#d97706" />
          <rect x="34" y="22.5" width="19" height="4" rx="2" fill="#ffffff" opacity="0.95" />
          <rect x="34" y="30" width="15" height="3.4" rx="1.7" fill="#ffffff" opacity="0.8" />
          <rect x="34" y="37" width="10.5" height="3.4" rx="1.7" fill="#ffffff" opacity="0.7" />
        </g>
      </svg>
    );
  }

  if (kind === 'link') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-link ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
          <linearGradient id={id('tile')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="32%" stopColor="#10b981" />
            <stop offset="78%" stopColor="#059669" />
            <stop offset="100%" stopColor="#065f46" />
          </linearGradient>
          <linearGradient id={id('chain')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#a7f3d0" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#064e3b" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="23" ry="3.8" fill="#064e3b" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <rect x="7" y="10.5" width="50" height="46" rx="15" fill={`url(#${id('depth')})`} />
          <rect x="7" y="7" width="50" height="46" rx="15" fill={`url(#${id('tile')})`} />
          <path d="M18 8.6h28c4.4 0 8 2.2 9.5 5.4-2.1-1.9-4.8-3-7.9-3H16.4c-3.1 0-5.8 1.1-7.9 3 1.5-3.2 5.1-5.4 9.5-5.4z" fill={`url(#${id('gloss')})`} />
          <g transform="rotate(-40 32 30)">
            <rect x="13.5" y="22.5" width="20" height="15" rx="7.5" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="5.2" />
            <rect x="30.5" y="22.5" width="20" height="15" rx="7.5" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="5.2" />
            <rect x="26" y="27.6" width="12" height="4.8" rx="2.4" fill="#ffffff" />
          </g>
        </g>
      </svg>
    );
  }

  if (kind === 'note') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-note ${className}`} aria-hidden="true">
        <defs>
          <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
          <linearGradient id={id('pad')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="30%" stopColor="#fb923c" />
            <stop offset="72%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={id('curl')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="100%" stopColor="#fdba74" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#7c2d12" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="58.5" rx="23" ry="3.8" fill="#7c2d12" opacity="0.28" />
        <g filter={`url(#${id('shadow')})`}>
          <path d="M8.5 16.5c0-4.4 3.6-8 8-8h31c4.4 0 8 3.6 8 8V43L40 57H16.5c-4.4 0-8-3.6-8-8V16.5z" fill={`url(#${id('depth')})`} />
          <path d="M8.5 13.5c0-4.4 3.6-8 8-8h31c4.4 0 8 3.6 8 8V40L40 54H16.5c-4.4 0-8-3.6-8-8V13.5z" fill={`url(#${id('pad')})`} />
          <path d="M8.5 13.5c0-4.4 3.6-8 8-8h31c4.4 0 8 3.6 8 8v3h-47v-3z" fill={`url(#${id('gloss')})`} />
          <path d="M40 54V44c0-2.2 1.8-4 4-4h11.5L40 54z" fill={`url(#${id('curl')})`} />
          <rect x="17" y="21.5" width="29" height="4" rx="2" fill="#ffffff" opacity="0.96" />
          <rect x="17" y="29.5" width="29" height="3.8" rx="1.9" fill="#ffffff" opacity="0.8" />
          <rect x="17" y="37.5" width="17.5" height="3.8" rx="1.9" fill="#ffffff" opacity="0.76" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={`vault-3d-icon is-all ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id('depth')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4338ca" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={id('box')} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="32%" stopColor="#6366f1" />
          <stop offset="76%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={id('shadow')} x="-25%" y="-25%" width="150%" height="160%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.2" floodColor="#1e1b4b" floodOpacity="0.4" />
        </filter>
      </defs>
      <ellipse cx="32" cy="58.5" rx="23" ry="3.8" fill="#1e1b4b" opacity="0.3" />
      <g filter={`url(#${id('shadow')})`}>
        <rect x="7" y="10.5" width="50" height="46" rx="15" fill={`url(#${id('depth')})`} />
        <rect x="7" y="7" width="50" height="46" rx="15" fill={`url(#${id('box')})`} />
        <path d="M18 8.6h28c4.4 0 8 2.2 9.5 5.4-2.1-1.9-4.8-3-7.9-3H16.4c-3.1 0-5.8 1.1-7.9 3 1.5-3.2 5.1-5.4 9.5-5.4z" fill={`url(#${id('gloss')})`} />
        <rect x="20" y="24" width="24" height="19" rx="5.5" fill="#ffffff" opacity="0.98" />
        <path d="M25.5 24v-4a6.5 6.5 0 0 1 13 0v4" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
        <circle cx="32" cy="33.5" r="2.8" fill="#4f46e5" />
      </g>
    </svg>
  );
}
