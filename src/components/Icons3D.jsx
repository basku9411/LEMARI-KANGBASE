import React, { useId } from 'react';

export function getItemIconName({ category, mimeType, name, type } = {}) {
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

export function Icon3D({ name = 'document', size = 64, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const id = (suffix) => `i3d-${name}-${uid}-${suffix}`;

  if (name === 'folder') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-folder ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('back')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ffc84d" />
            <stop offset="55%" stopColor="#f29b1d" />
            <stop offset="100%" stopColor="#c46a05" />
          </linearGradient>
          <linearGradient id={id('paper1')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e5edff" />
          </linearGradient>
          <linearGradient id={id('paper2')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#eef4ff" />
            <stop offset="100%" stopColor="#d3e0fa" />
          </linearGradient>
          <linearGradient id={id('front')} x1="0.05" y1="0" x2="0.95" y2="1">
            <stop offset="0%" stopColor="#ffea85" />
            <stop offset="35%" stopColor="#ffca42" />
            <stop offset="78%" stopColor="#f39a17" />
            <stop offset="100%" stopColor="#cf6f05" />
          </linearGradient>
          <linearGradient id={id('rim')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('gloss')} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#78350f" floodOpacity="0.34" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="22" ry="4" fill="#78350f" opacity="0.22" />
        <g filter={`url(#${id('sh')})`}>
          <path
            d="M7 16c0-3.5 2.8-6.3 6.3-6.3h12.1c2.1 0 4 1 5.2 2.8l1.9 2.8c.7 1 1.8 1.5 3 1.5H50.7c3.5 0 6.3 2.8 6.3 6.3v23.4c0 3.5-2.8 6.3-6.3 6.3H13.3C9.8 52.8 7 50 7 46.5V16z"
            fill={`url(#${id('back')})`}
          />
          <rect x="13" y="16" width="38" height="19" rx="4" transform="rotate(-1.5 32 25.5)" fill={`url(#${id('paper2')})`} />
          <rect x="11.5" y="18.5" width="41" height="18" rx="4" fill={`url(#${id('paper1')})`} />
          <rect x="17" y="21.8" width="16" height="2.4" rx="1.2" fill="#cbd5e1" />
          <rect x="17" y="25.8" width="24" height="2.2" rx="1.1" fill="#dbe4f3" />
          <path
            d="M6.2 26.8c0-3 2.4-5.4 5.4-5.4h40.8c3 0 5.4 2.4 5.4 5.4l-2.1 20.6c-.3 3.3-3.1 5.8-6.4 5.8H14.7c-3.3 0-6.1-2.5-6.4-5.8L6.2 26.8z"
            fill={`url(#${id('front')})`}
          />
          <path
            d="M11.6 22.6h40.8c2.2 0 4.1 1.4 4.8 3.4-.9-1.2-2.4-2-4.1-2H10.9c-1.7 0-3.2.8-4.1 2 .7-2 2.6-3.4 4.8-3.4z"
            fill={`url(#${id('rim')})`}
          />
          <path
            d="M8.8 26.2h23c-4.5 9.2-11.2 17-21.1 22.2l-1.9-22.2z"
            fill={`url(#${id('gloss')})`}
          />
          <rect x="22" y="34.5" width="20" height="4.8" rx="2.4" fill="#92400e" opacity="0.2" />
          <rect x="22" y="33.5" width="20" height="4.2" rx="2.1" fill="#fffbeb" opacity="0.62" />
        </g>
      </svg>
    );
  }

  if (name === 'photo') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-photo ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('rear')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffaad2" />
            <stop offset="100%" stopColor="#be185d" />
          </linearGradient>
          <linearGradient id={id('frame')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ff88be" />
            <stop offset="45%" stopColor="#ec3888" />
            <stop offset="100%" stopColor="#9d174d" />
          </linearGradient>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#fce7f3" />
            <stop offset="100%" stopColor="#fbcfe8" />
          </linearGradient>
          <linearGradient id={id('m1')} x1="0" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#ff5ca3" />
            <stop offset="100%" stopColor="#9d174d" />
          </linearGradient>
          <linearGradient id={id('m2')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c026d3" />
            <stop offset="100%" stopColor="#701a75" />
          </linearGradient>
          <radialGradient id={id('sun')} cx="0.38" cy="0.35" r="0.65">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#831843" floodOpacity="0.36" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="22" ry="4" fill="#831843" opacity="0.22" />
        <g filter={`url(#${id('sh')})`}>
          <rect x="14" y="8" width="40" height="40" rx="11" transform="rotate(-9 34 28)" fill={`url(#${id('rear')})`} opacity="0.72" />
          <rect x="9" y="12.5" width="46" height="40.5" rx="12" fill="#831843" opacity="0.32" transform="translate(0 2)" />
          <rect x="9" y="11" width="46" height="41.5" rx="12" fill={`url(#${id('frame')})`} />
          <rect x="13.5" y="15.5" width="37" height="28.5" rx="7.5" fill={`url(#${id('sky')})`} />
          <circle cx="24" cy="23.5" r="4.8" fill={`url(#${id('sun')})`} />
          <path d="M13.5 39.5l9.2-9.2c1.1-1.1 2.9-1.1 4 0l4.8 4.8 5.2-5.2c1.1-1.1 2.9-1.1 4 0l9.8 9.6v1.8c0 1.5-1.2 2.7-2.7 2.7H16.2c-1.5 0-2.7-1.2-2.7-2.7v-1.8z" fill={`url(#${id('m2')})`} opacity="0.7" />
          <path d="M13.5 41l8.5-7.8c1-.9 2.5-.9 3.5 0l5.5 5 5.4-5.4c1-1 2.6-1 3.6 0l10.5 9.2v0c0 1.1-.9 2-2 2h-33c-1.1 0-2-.9-2-2z" fill={`url(#${id('m1')})`} />
          <path d="M15.5 12.6h33c3.6 0 6.7 1.8 8.1 4.4-1.8-1.5-4.1-2.4-6.8-2.4H14.2c-2.7 0-5 .9-6.8 2.4 1.4-2.6 4.5-4.4 8.1-4.4z" fill="#ffffff" opacity="0.58" />
          <circle cx="48.5" cy="48" r="2.2" fill="#fce7f3" opacity="0.75" />
          <rect x="17" y="46.8" width="12" height="2.4" rx="1.2" fill="#fce7f3" opacity="0.5" />
        </g>
      </svg>
    );
  }

  if (name === 'video') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-video ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('body')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#c4b5fd" />
            <stop offset="30%" stopColor="#8b5cf6" />
            <stop offset="78%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <linearGradient id={id('clap')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ddd6fe" />
            <stop offset="100%" stopColor="#7c3aed" />
          </linearGradient>
          <linearGradient id={id('play')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#ede9fe" />
          </linearGradient>
          <radialGradient id={id('disc')} cx="0.35" cy="0.3" r="0.75">
            <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#2e1065" stopOpacity="0.55" />
          </radialGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#3b0764" floodOpacity="0.38" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="22.5" ry="4" fill="#3b0764" opacity="0.24" />
        <g filter={`url(#${id('sh')})`}>
          <rect x="7" y="13.5" width="50" height="39.5" rx="12" fill="#2e1065" opacity="0.3" transform="translate(0 2)" />
          <rect x="7" y="12" width="50" height="40.5" rx="12" fill={`url(#${id('body')})`} />
          <path d="M7 20c0-4.4 3.6-8 8-8h34c4.4 0 8 3.6 8 8v3.5H7V20z" fill={`url(#${id('clap')})`} />
          <path d="M14.5 12l5 11.5h5.8l-5-11.5h-5.8zm13.5 0l5 11.5h5.8l-5-11.5H28zm13.5 0l5 11.5h5.5l-5-11.5h-5.5z" fill="#ffffff" opacity="0.42" />
          <rect x="7" y="23.2" width="50" height="1.8" fill="#4c1d95" opacity="0.35" />
          <circle cx="32" cy="38" r="11.5" fill={`url(#${id('disc')})`} stroke="#ede9fe" strokeOpacity="0.35" strokeWidth="1.2" />
          <path d="M27.8 30.9c0-1.7 1.8-2.7 3.2-1.9l10.6 6.1c1.4.8 1.4 2.9 0 3.7L31 44.9c-1.4.8-3.2-.2-3.2-1.9V30.9z" fill={`url(#${id('play')})`} />
          <path d="M15 13.4h34c3.8 0 7 1.9 8.2 4.6-1.8-1.5-4.2-2.4-7-2.4H13.8c-2.8 0-5.2.9-7 2.4 1.2-2.7 4.4-4.6 8.2-4.6z" fill="#ffffff" opacity="0.48" />
        </g>
      </svg>
    );
  }

  if (name === 'document' || name === 'pdf') {
    const isPdf = name === 'pdf';
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-document ${isPdf ? 'is-pdf' : ''} ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('back')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#fda4af' : '#93c5fd'} />
            <stop offset="100%" stopColor={isPdf ? '#be123c' : '#1d4ed8'} />
          </linearGradient>
          <linearGradient id={id('page')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor={isPdf ? '#fb7185' : '#60a5fa'} />
            <stop offset="50%" stopColor={isPdf ? '#e11d48' : '#2563eb'} />
            <stop offset="100%" stopColor={isPdf ? '#9f1239' : '#1e3a8a'} />
          </linearGradient>
          <linearGradient id={id('fold')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor={isPdf ? '#fecdd3' : '#dbeafe'} />
          </linearGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor={isPdf ? '#881337' : '#172554'} floodOpacity="0.34" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="20.5" ry="4" fill={isPdf ? '#881337' : '#172554'} opacity="0.2" />
        <g filter={`url(#${id('sh')})`}>
          <rect x="17" y="7.5" width="35" height="44" rx="8.5" transform="rotate(4 34.5 29.5)" fill={`url(#${id('back')})`} opacity="0.65" />
          <path d="M11 16.5c0-4 3.2-7.2 7.2-7.2h21.1L51.5 21.5v25.8c0 4-3.2 7.2-7.2 7.2H18.2c-4 0-7.2-3.2-7.2-7.2V16.5z" fill={`url(#${id('page')})`} />
          <path d="M39.3 9.3v8c0 2.3 1.9 4.2 4.2 4.2h8L39.3 9.3z" fill={`url(#${id('fold')})`} />
          <path d="M18.2 10.7h20.5l-1.4-1.4H18.2c-3.5 0-6.4 2.4-7 5.8 1.2-2.6 3.9-4.4 7-4.4z" fill="#ffffff" opacity="0.48" />
          <rect x="18" y="25" width="21" height="4" rx="2" fill="#ffffff" opacity="0.95" />
          <rect x="18" y="32.5" width="26.5" height="3.6" rx="1.8" fill="#ffffff" opacity="0.78" />
          <rect x="18" y="39.5" width="18" height="3.6" rx="1.8" fill="#ffffff" opacity="0.72" />
          {isPdf && (
            <>
              <rect x="31" y="42.5" width="18" height="9.2" rx="3.2" fill="#ffffff" opacity="0.96" />
              <text x="40" y="48.9" textAnchor="middle" fontSize="6.1" fontWeight="800" fill="#be123c" fontFamily="sans-serif">
                PDF
              </text>
            </>
          )}
        </g>
      </svg>
    );
  }

  if (name === 'identity') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-identity ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('card')} x1="0.05" y1="0" x2="0.95" y2="1">
            <stop offset="0%" stopColor="#ffe580" />
            <stop offset="40%" stopColor="#f5a623" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id={id('badge')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffdf5" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
          <linearGradient id={id('chip')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#78350f" floodOpacity="0.34" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56" rx="23.5" ry="4" fill="#78350f" opacity="0.22" />
        <g filter={`url(#${id('sh')})`}>
          <rect x="6" y="14.5" width="52" height="36" rx="10.5" fill="#78350f" opacity="0.26" transform="translate(0 2)" />
          <rect x="6" y="12.5" width="52" height="37" rx="10.5" fill={`url(#${id('card')})`} />
          <path d="M16 14h32c4.2 0 7.7 1.7 9.2 4.3-2-1.5-4.6-2.4-7.5-2.4H14.3c-2.9 0-5.5.9-7.5 2.4 1.5-2.6 5-4.3 9.2-4.3z" fill="#ffffff" opacity="0.58" />
          <rect x="12" y="21" width="16.5" height="21" rx="5.2" fill={`url(#${id('badge')})`} />
          <circle cx="20.25" cy="28.2" r="3.6" fill="#d97706" />
          <path d="M14.8 39.2c.6-3 2.8-4.7 5.45-4.7s4.85 1.7 5.45 4.7" fill="#d97706" />
          <rect x="33.5" y="22.5" width="17.5" height="4" rx="2" fill="#ffffff" opacity="0.94" />
          <rect x="33.5" y="29.5" width="14" height="3.2" rx="1.6" fill="#ffffff" opacity="0.78" />
          <rect x="33.5" y="35.8" width="9.5" height="3.2" rx="1.6" fill="#ffffff" opacity="0.65" />
          <rect x="46" y="35.2" width="6" height="5" rx="1.5" fill={`url(#${id('chip')})`} stroke="#b45309" strokeOpacity="0.4" strokeWidth="0.6" />
        </g>
      </svg>
    );
  }

  if (name === 'link') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-link ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('tile')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="45%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={id('chain')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#d1fae5" />
          </linearGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#064e3b" floodOpacity="0.34" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="21.5" ry="4" fill="#064e3b" opacity="0.22" />
        <g filter={`url(#${id('sh')})`}>
          <rect x="9" y="11" width="46" height="44" rx="14.5" fill="#064e3b" opacity="0.26" transform="translate(0 2)" />
          <rect x="9" y="9" width="46" height="45.5" rx="14.5" fill={`url(#${id('tile')})`} />
          <path d="M18 10.6h28c4.2 0 7.6 1.9 9 4.6-1.9-1.5-4.3-2.5-7.2-2.5H16.2c-2.9 0-5.3 1-7.2 2.5 1.4-2.7 4.8-4.6 9-4.6z" fill="#ffffff" opacity="0.52" />
          <g transform="rotate(-40 32 32)">
            <rect x="14.5" y="24.5" width="18.5" height="15" rx="7.5" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="5" />
            <rect x="31" y="24.5" width="18.5" height="15" rx="7.5" fill="none" stroke={`url(#${id('chain')})`} strokeWidth="5" />
            <rect x="25.5" y="29.6" width="13" height="4.8" rx="2.4" fill="#ffffff" />
          </g>
        </g>
      </svg>
    );
  }

  if (name === 'note') {
    return (
      <svg
        viewBox="2 2 60 60"
        width={size}
        height={size}
        className={`vault-3d-icon is-note ${className}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={id('pad')} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#fdba74" />
            <stop offset="45%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={id('curl')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="100%" stopColor="#fed7aa" />
          </linearGradient>
          <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
            <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#7c2d12" floodOpacity="0.34" />
          </filter>
        </defs>
        <ellipse cx="32" cy="56.5" rx="21" ry="4" fill="#7c2d12" opacity="0.22" />
        <g filter={`url(#${id('sh')})`}>
          <path d="M10.5 16c0-4 3.2-7.2 7.2-7.2h28.6c4 0 7.2 3.2 7.2 7.2v24.5L39.5 54.5H17.7c-4 0-7.2-3.2-7.2-7.2V16z" fill={`url(#${id('pad')})`} />
          <path d="M10.5 16c0-4 3.2-7.2 7.2-7.2h28.6c4 0 7.2 3.2 7.2 7.2v3H10.5v-3z" fill="#ffffff" opacity="0.3" />
          <path d="M39.5 54.5v-9.8c0-2.3 1.9-4.2 4.2-4.2h9.8l-14 14z" fill={`url(#${id('curl')})`} />
          <rect x="18.5" y="23.2" width="25" height="4" rx="2" fill="#ffffff" opacity="0.95" />
          <rect x="18.5" y="31" width="25" height="3.6" rx="1.8" fill="#ffffff" opacity="0.78" />
          <rect x="18.5" y="38.5" width="16" height="3.6" rx="1.8" fill="#ffffff" opacity="0.74" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="2 2 60 60"
      width={size}
      height={size}
      className={`vault-3d-icon is-all ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id('box')} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#a5b4fc" />
          <stop offset="45%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#3730a3" />
        </linearGradient>
        <filter id={id('sh')} x="-24%" y="-20%" width="148%" height="156%">
          <feDropShadow dx="0" dy="5" stdDeviation="3.4" floodColor="#1e1b4b" floodOpacity="0.36" />
        </filter>
      </defs>
      <ellipse cx="32" cy="56.5" rx="21.5" ry="4" fill="#1e1b4b" opacity="0.24" />
      <g filter={`url(#${id('sh')})`}>
        <rect x="9" y="9" width="46" height="45.5" rx="14.5" fill={`url(#${id('box')})`} />
        <path d="M18 10.6h28c4.2 0 7.6 1.9 9 4.6-1.9-1.5-4.3-2.5-7.2-2.5H16.2c-2.9 0-5.3 1-7.2 2.5 1.4-2.7 4.8-4.6 9-4.6z" fill="#ffffff" opacity="0.52" />
        <rect x="20.5" y="24.5" width="23" height="17.5" rx="5.2" fill="#ffffff" opacity="0.96" />
        <path d="M25.5 24.5V21a6.5 6.5 0 0 1 13 0v3.5" fill="none" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" />
        <circle cx="32" cy="33.2" r="2.7" fill="#4f46e5" />
      </g>
    </svg>
  );
}
