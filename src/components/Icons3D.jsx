import React, { useId } from 'react';

export function getItemIconName(item) {
  if (!item) return 'document';
  const mime = String(item.mimeType || '').toLowerCase();
  const name = String(item.name || '').toLowerCase();
  const format = String(item.format || '').toLowerCase();
  if (item.category === 'identity') return 'identity';
  if (item.category === 'link') return 'link';
  if (item.category === 'note') return 'note';
  if (mime.startsWith('image/') || item.category === 'photo') return 'photo';
  if (mime.startsWith('video/') || item.category === 'video') return 'video';
  if (mime === 'application/pdf' || format === 'pdf' || name.endsWith('.pdf')) return 'pdf';
  return 'document';
}

export function Icon3D({ name = 'document', size = 64, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const commonProps = {
    width: size,
    height: size,
    viewBox: '2 2 60 60',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    className: `icon-3d ${className}`.trim(),
    'aria-hidden': 'true',
  };

  if (name === 'folder') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.2" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#3b2000" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#3b2000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-back`} x1="8" y1="8" x2="56" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffca4b" />
            <stop offset="48%" stopColor="#e89412" />
            <stop offset="100%" stopColor="#a85c00" />
          </linearGradient>
          <linearGradient id={`${uid}-paper1`} x1="14" y1="14" x2="48" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0e7ff" />
            <stop offset="100%" stopColor="#b8c6e8" />
          </linearGradient>
          <linearGradient id={`${uid}-paper2`} x1="16" y1="15" x2="48" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f3f6fc" />
            <stop offset="100%" stopColor="#dbe3f4" />
          </linearGradient>
          <linearGradient id={`${uid}-flap`} x1="10" y1="20" x2="54" y2="55" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fff0a6" />
            <stop offset="22%" stopColor="#ffd24d" />
            <stop offset="60%" stopColor="#f5a51a" />
            <stop offset="100%" stopColor="#c96e04" />
          </linearGradient>
          <linearGradient id={`${uid}-sheen`} x1="12" y1="20" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#fff8d6" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="6" y1="21" x2="58" y2="27" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffbe0" stopOpacity="0.98" />
            <stop offset="50%" stopColor="#ffe27a" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#fff4b8" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56.5" rx="25" ry="4.6" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <path
          d="M6.5 16.5C6.5 12.634 9.634 9.5 13.5 9.5H24.2C26.2 9.5 28.05 10.42 29.25 11.98L31.7 15.1H50.5C54.366 15.1 57.5 18.234 57.5 22.1V45.5C57.5 49.366 54.366 52.5 50.5 52.5H13.5C9.634 52.5 6.5 49.366 6.5 45.5V16.5Z"
          fill={`url(#${uid}-back)`}
        />
        <path
          d="M13.5 10.2H24.1C25.8 10.2 27.4 11 28.5 12.3L31.1 15.7H50.4C53.6 15.7 56.2 17.9 56.7 21"
          stroke="#fff3c4"
          strokeOpacity="0.72"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <rect x="13" y="16" width="38" height="22" rx="4.5" transform="rotate(-3 32 27)" fill={`url(#${uid}-paper1)`} />
        <rect x="12" y="17.5" width="40" height="23" rx="4.5" fill={`url(#${uid}-paper2)`} />
        <rect x="16.5" y="21" width="16" height="2.4" rx="1.2" fill="#cbd5e1" />
        <rect x="35" y="21" width="12" height="2.4" rx="1.2" fill="#fcd34d" fillOpacity="0.75" />
        <rect x="6" y="19.8" width="52" height="33" rx="9" fill="#6b3400" fillOpacity="0.22" />
        <path
          d="M4.8 26.8C4.8 23.486 7.486 20.8 10.8 20.8H53.2C56.514 20.8 59.2 23.486 59.2 26.8L56.9 47.6C56.5 51.35 53.35 54.2 49.58 54.2H14.42C10.65 54.2 7.5 51.35 7.1 47.6L4.8 26.8Z"
          fill={`url(#${uid}-flap)`}
        />
        <path
          d="M7.5 22.2H56.5C57.9 22.2 58.9 23.5 58.7 25L57.5 34C46 29.8 23 30.8 6.2 38.2L5.3 25C5.1 23.5 6.1 22.2 7.5 22.2Z"
          fill={`url(#${uid}-sheen)`}
        />
        <rect x="21" y="28.5" width="22" height="4.2" rx="2.1" fill="#8f4a00" fillOpacity="0.18" />
        <rect x="21" y="27.8" width="22" height="3.2" rx="1.6" fill="#fff8d6" fillOpacity="0.55" />
        <path
          d="M5.6 26.2C5.8 23.6 8 21.6 10.8 21.6H53.2C56 21.6 58.2 23.6 58.4 26.2"
          stroke={`url(#${uid}-rim)`}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M9.8 50.6C11.2 52 13 52.8 15 52.8H49C51 52.8 52.8 52 54.2 50.6"
          stroke="#7a3e00"
          strokeOpacity="0.52"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === 'photo') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6b103f" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#6b103f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-rear`} x1="16" y1="6" x2="56" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffd1e8" />
            <stop offset="50%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#be185d" />
          </linearGradient>
          <linearGradient id={`${uid}-frame`} x1="6" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#f1f4fc" />
            <stop offset="100%" stopColor="#ced7ea" />
          </linearGradient>
          <linearGradient id={`${uid}-sky`} x1="10" y1="14" x2="48" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ff6fb5" />
            <stop offset="38%" stopColor="#a855f7" />
            <stop offset="75%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
          <radialGradient id={`${uid}-sunGlow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff7ae" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-sun`} cx="35%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
          <linearGradient id={`${uid}-m1`} x1="10" y1="29" x2="36" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="55%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#134e4a" />
          </linearGradient>
          <linearGradient id={`${uid}-m2`} x1="25" y1="24" x2="50" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="45%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#065f46" />
          </linearGradient>
          <linearGradient id={`${uid}-gloss`} x1="10" y1="15" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${uid}-clip`}>
            <rect x="10.5" y="15.5" width="39" height="30.5" rx="7" />
          </clipPath>
        </defs>
        <ellipse cx="32" cy="56.8" rx="24.5" ry="4.5" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <rect x="13" y="7" width="44" height="43" rx="11" transform="rotate(8 35 28.5)" fill={`url(#${uid}-rear)`} />
        <path
          d="M17 10L51 14.5C53.2 14.8 54.7 16.7 54.4 18.8"
          stroke="#fff1f7"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <rect x="6" y="13.5" width="48" height="42.5" rx="11" fill="#8fa0be" fillOpacity="0.42" />
        <rect x="6" y="10.5" width="48" height="42.5" rx="11" fill={`url(#${uid}-frame)`} stroke="#ffffff" strokeWidth="1.4" />
        <g clipPath={`url(#${uid}-clip)`}>
          <rect x="10.5" y="15.5" width="39" height="30.5" rx="7" fill={`url(#${uid}-sky)`} />
          <circle cx="20.5" cy="24.5" r="10.5" fill={`url(#${uid}-sunGlow)`} />
          <circle cx="20.5" cy="24.5" r="5" fill={`url(#${uid}-sun)`} />
          <ellipse cx="35.5" cy="21" rx="6.5" ry="2.2" fill="#ffe4f2" fillOpacity="0.32" />
          <path d="M8 42.5L20.5 29.5L31.5 40.5L38 33L52 46.5H8V42.5Z" fill={`url(#${uid}-m1)`} />
          <path d="M22.5 46.5L36.5 26.8L52 42V47H22.5Z" fill={`url(#${uid}-m2)`} />
          <path d="M36.5 26.8L41.8 32L37.5 31.2L35.2 33.4L33.2 31.4L36.5 26.8Z" fill="#ecfdf5" fillOpacity="0.82" />
          <path d="M10.5 15.5H49.5V22.5C37 21 22 24.5 10.5 31V15.5Z" fill={`url(#${uid}-gloss)`} />
        </g>
        <rect x="10.5" y="15.5" width="39" height="30.5" rx="7" stroke="#0f172a" strokeOpacity="0.12" strokeWidth="1" />
        <path
          d="M12 49.6H48"
          stroke="#94a3b8"
          strokeOpacity="0.45"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === 'video') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2e1065" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#2e1065" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-edge`} x1="6" y1="12" x2="58" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#2e1065" />
          </linearGradient>
          <linearGradient id={`${uid}-body`} x1="6" y1="7" x2="58" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e9d5ff" />
            <stop offset="16%" stopColor="#c084fc" />
            <stop offset="52%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
          <linearGradient id={`${uid}-screen`} x1="18" y1="14" x2="46" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6d28d9" />
            <stop offset="100%" stopColor="#3b0764" />
          </linearGradient>
          <linearGradient id={`${uid}-play`} x1="27" y1="20" x2="42" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f3e8ff" />
            <stop offset="100%" stopColor="#d8b4fe" />
          </linearGradient>
          <radialGradient id={`${uid}-orb`} cx="32%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.58" />
            <stop offset="48%" stopColor="#ede9fe" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.32" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="56.5" rx="24.5" ry="4.5" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <rect x="5" y="13" width="54" height="41.5" rx="14" fill={`url(#${uid}-edge)`} />
        <rect x="5" y="8" width="54" height="41.5" rx="14" fill={`url(#${uid}-body)`} />
        <path
          d="M17 9.4H47C51.6 9.4 55.2 12 56.5 16C44 13 21 14 7.5 18.8C8.3 13 12 9.4 17 9.4Z"
          fill="#ffffff"
          fillOpacity="0.32"
        />
        <rect x="16.5" y="12.5" width="31" height="32.5" rx="8" fill={`url(#${uid}-screen)`} fillOpacity="0.45" />
        {[14, 26.5, 39].map((y) => (
          <React.Fragment key={y}>
            <rect x="9.5" y={y} width="4.8" height="4.8" rx="1.6" fill="#2e1065" fillOpacity="0.32" transform="translate(0 0.8)" />
            <rect x="9.5" y={y} width="4.8" height="4.8" rx="1.6" fill="#f5f3ff" fillOpacity="0.82" />
            <rect x="49.7" y={y} width="4.8" height="4.8" rx="1.6" fill="#2e1065" fillOpacity="0.32" transform="translate(0 0.8)" />
            <rect x="49.7" y={y} width="4.8" height="4.8" rx="1.6" fill="#f5f3ff" fillOpacity="0.82" />
          </React.Fragment>
        ))}
        <circle cx="32" cy="30.2" r="14" fill="#1e0b42" fillOpacity="0.42" />
        <circle cx="32" cy="28.6" r="14" fill={`url(#${uid}-orb)`} stroke="#ffffff" strokeOpacity="0.58" strokeWidth="1.4" />
        <path
          d="M27.8 22.1C27.8 20.7 29.3 19.9 30.5 20.6L40.6 26.8C41.8 27.5 41.8 29.2 40.6 29.9L30.5 36.1C29.3 36.8 27.8 36 27.8 34.6V22.1Z"
          fill="#2e1065"
          fillOpacity="0.32"
          transform="translate(0 1.6)"
        />
        <path
          d="M27.8 22.1C27.8 20.7 29.3 19.9 30.5 20.6L40.6 26.8C41.8 27.5 41.8 29.2 40.6 29.9L30.5 36.1C29.3 36.8 27.8 36 27.8 34.6V22.1Z"
          fill={`url(#${uid}-play)`}
        />
      </svg>
    );
  }

  if (name === 'pdf') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-sheet`} x1="12" y1="5" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="68%" stopColor="#f3f6fc" />
            <stop offset="100%" stopColor="#d1daeb" />
          </linearGradient>
          <linearGradient id={`${uid}-fold`} x1="36" y1="6" x2="52" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#b8c4d9" />
          </linearGradient>
          <linearGradient id={`${uid}-badge`} x1="6" y1="28" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="18%" stopColor="#fb7185" />
            <stop offset="56%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56.8" rx="22" ry="4.4" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <path d="M15 11.5C15 8.8 17.2 6.5 20 6.5H40L53.5 20V49.5C53.5 52.5 51 55 48 55H20C17.2 55 15 52.8 15 50V11.5Z" fill="#a8b5cb" fillOpacity="0.65" />
        <path d="M12.5 9.5C12.5 6.739 14.739 4.5 17.5 4.5H38.5L52 18V48C52 50.761 49.761 53 47 53H17.5C14.739 53 12.5 50.761 12.5 48V9.5Z" fill={`url(#${uid}-sheet)`} stroke="#ffffff" strokeWidth="1.2" />
        <path d="M38.5 4.5L52 18H43C40.515 18 38.5 15.985 38.5 13.5V4.5Z" fill={`url(#${uid}-fold)`} />
        <path d="M39.5 18H51.5L51.5 22L40 19L39.5 18Z" fill="#475569" fillOpacity="0.24" />
        <rect x="19" y="14.5" width="14" height="3" rx="1.5" fill="#cbd5e1" />
        <rect x="19" y="21" width="24" height="3" rx="1.5" fill="#cbd5e1" />
        <rect x="19" y="47" width="21" height="2.4" rx="1.2" fill="#e2e8f0" />
        <rect x="6" y="30" width="41" height="17" rx="6" fill="#590a22" fillOpacity="0.4" />
        <rect x="6" y="28" width="41" height="17" rx="6" fill={`url(#${uid}-badge)`} />
        <path d="M9.5 29.6H43.5C44.5 29.6 45.4 30.3 45.6 31.2" stroke="#ffe4e6" strokeOpacity="0.82" strokeWidth="1.2" strokeLinecap="round" />
        <text x="26.5" y="40" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" fontFamily="DM Sans, sans-serif" letterSpacing="1">PDF</text>
      </svg>
    );
  }

  if (name === 'document') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-rear`} x1="16" y1="6" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id={`${uid}-sheet`} x1="10" y1="5" x2="52" y2="53" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="66%" stopColor="#f0f6ff" />
            <stop offset="100%" stopColor="#cfe0ff" />
          </linearGradient>
          <linearGradient id={`${uid}-fold`} x1="36" y1="5" x2="52" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#eff6ff" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
          <linearGradient id={`${uid}-head`} x1="17" y1="14" x2="36" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56.8" rx="22" ry="4.4" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <path d="M15 11C15 8.2 17.2 6 20 6H40.5L53.5 19V49.5C53.5 52.5 51 55 48 55H20C17.2 55 15 52.8 15 50V11Z" fill={`url(#${uid}-rear)`} fillOpacity="0.82" />
        <path d="M10.5 9.5C10.5 6.739 12.739 4.5 15.5 4.5H37L50.5 18V48C50.5 50.761 48.261 53 45.5 53H15.5C12.739 53 10.5 50.761 10.5 48V9.5Z" fill={`url(#${uid}-sheet)`} stroke="#ffffff" strokeWidth="1.3" />
        <path d="M37 4.5L50.5 18H41.5C39.015 18 37 15.985 37 13.5V4.5Z" fill={`url(#${uid}-fold)`} />
        <path d="M37.5 18H50L50 22L38 19Z" fill="#1e40af" fillOpacity="0.22" />
        <rect x="17.5" y="14.5" width="15" height="6" rx="3" fill="#1e3a8a" fillOpacity="0.2" transform="translate(0 1)" />
        <rect x="17.5" y="14" width="15" height="6" rx="3" fill={`url(#${uid}-head)`} />
        <rect x="17.5" y="25.5" width="26" height="3.6" rx="1.8" fill="#3b82f6" />
        <rect x="17.5" y="33" width="26" height="3.6" rx="1.8" fill="#60a5fa" />
        <rect x="17.5" y="40.5" width="18" height="3.6" rx="1.8" fill="#93c5fd" />
      </svg>
    );
  }

  if (name === 'identity') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#78350f" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-edge`} x1="4" y1="16" x2="60" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#451a03" />
          </linearGradient>
          <linearGradient id={`${uid}-card`} x1="4" y1="10" x2="60" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef3c7" />
            <stop offset="22%" stopColor="#fcd34d" />
            <stop offset="58%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id={`${uid}-chip`} x1="11" y1="20" x2="26" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#fde68a" />
          </linearGradient>
          <linearGradient id={`${uid}-gloss`} x1="6" y1="11" x2="46" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="48%" stopColor="#fffbeb" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="55.5" rx="26" ry="4.6" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <rect x="4" y="16" width="56" height="37" rx="10" fill={`url(#${uid}-edge)`} />
        <rect x="4" y="11" width="56" height="37" rx="10" fill={`url(#${uid}-card)`} />
        <path d="M13 12.2H51C55.4 12.2 58.6 15 58.8 19.2V23C43 18.8 20 21.5 5.2 28.5V19.2C5.4 15 8.6 12.2 13 12.2Z" fill={`url(#${uid}-gloss)`} />
        <rect x="11" y="21.5" width="15.5" height="17.5" rx="4.5" fill="#78350f" fillOpacity="0.32" />
        <rect x="11" y="19.8" width="15.5" height="17.5" rx="4.5" fill={`url(#${uid}-chip)`} stroke="#ffffff" strokeWidth="1" />
        <circle cx="18.75" cy="25.6" r="3" fill="#d97706" />
        <path d="M13.8 33.8C14.3 31.2 16.2 29.8 18.75 29.8C21.3 29.8 23.2 31.2 23.7 33.8" stroke="#b45309" strokeWidth="2.3" strokeLinecap="round" />
        <rect x="31.5" y="21.5" width="22" height="3.8" rx="1.9" fill="#ffffff" fillOpacity="0.96" />
        <rect x="31.5" y="28.2" width="16.5" height="3.2" rx="1.6" fill="#fef3c7" fillOpacity="0.88" />
        <rect x="31.5" y="34.2" width="19.5" height="3.2" rx="1.6" fill="#fef3c7" fillOpacity="0.72" />
        <rect x="11" y="41.5" width="42" height="2.6" rx="1.3" fill="#78350f" fillOpacity="0.28" />
        <path d="M11 12.2H53" stroke="#fffbeb" strokeOpacity="0.82" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === 'link') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#064e3b" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-g1`} x1="8" y1="24" x2="38" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7f3d0" />
            <stop offset="28%" stopColor="#34d399" />
            <stop offset="68%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064e3b" />
          </linearGradient>
          <linearGradient id={`${uid}-g2`} x1="24" y1="8" x2="56" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ccfbf1" />
            <stop offset="28%" stopColor="#2dd4bf" />
            <stop offset="68%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#115e59" />
          </linearGradient>
        </defs>
        <ellipse cx="32" cy="56.5" rx="22" ry="4.4" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <g transform="rotate(-45 32 32)">
          <rect x="6.5" y="21.5" width="31" height="21" rx="10.5" stroke="#022c22" strokeOpacity="0.35" strokeWidth="8.2" transform="translate(0 2.5)" />
          <rect x="6.5" y="21.5" width="31" height="21" rx="10.5" stroke={`url(#${uid}-g1)`} strokeWidth="7.8" />
          <path d="M14.5 21.8H30" stroke="#ecfdf5" strokeOpacity="0.88" strokeWidth="2.1" strokeLinecap="round" />
          <rect x="26.5" y="21.5" width="31" height="21" rx="10.5" stroke="#042f2e" strokeOpacity="0.35" strokeWidth="8.2" transform="translate(0 2.5)" />
          <rect x="26.5" y="21.5" width="31" height="21" rx="10.5" stroke={`url(#${uid}-g2)`} strokeWidth="7.8" />
          <path d="M34.5 21.8H50" stroke="#ffffff" strokeOpacity="0.92" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M37.5 26C37.5 23.5 36.2 21.9 33.8 21.6" stroke="#10b981" strokeWidth="7.6" strokeLinecap="round" />
          <path d="M36.5 22.8L34 21.8" stroke="#ecfdf5" strokeOpacity="0.72" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (name === 'note') {
    return (
      <svg {...commonProps}>
        <defs>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.1" />
          </filter>
          <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7c2d12" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-pad`} x1="8" y1="8" x2="50" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fffaf5" />
            <stop offset="56%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#fdba74" />
          </linearGradient>
          <linearGradient id={`${uid}-top`} x1="8" y1="7" x2="50" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fb923c" />
            <stop offset="55%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id={`${uid}-pen`} x1="34" y1="18" x2="58" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a5b4fc" />
            <stop offset="45%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#312e81" />
          </linearGradient>
          <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
        </defs>
        <ellipse cx="31" cy="56.8" rx="23" ry="4.4" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
        <rect x="9.5" y="13" width="41" height="42" rx="9" fill="#c2410c" fillOpacity="0.58" />
        <rect x="8.5" y="9" width="41" height="42" rx="9" fill={`url(#${uid}-pad)`} stroke="#ffffff" strokeWidth="1" />
        <path d="M8.5 16C8.5 12.134 11.634 9 15.5 9H42.5C46.366 9 49.5 12.134 49.5 16V19H8.5V16Z" fill={`url(#${uid}-top)`} />
        <path d="M12.5 10.6H45.5" stroke="#ffedd5" strokeOpacity="0.65" strokeWidth="1.2" strokeLinecap="round" />
        {[17.5, 29, 40.5].map((cx) => (
          <React.Fragment key={cx}>
            <circle cx={cx} cy="14" r="2.2" fill="#7c2d12" fillOpacity="0.45" />
            <rect x={cx - 1.4} y="5.5" width="2.8" height="9" rx="1.4" fill={`url(#${uid}-metal)`} />
          </React.Fragment>
        ))}
        <rect x="15.5" y="25.5" width="23" height="3" rx="1.5" fill="#c2410c" fillOpacity="0.5" />
        <rect x="15.5" y="32.5" width="19" height="3" rx="1.5" fill="#c2410c" fillOpacity="0.38" />
        <rect x="15.5" y="39.5" width="14.5" height="3" rx="1.5" fill="#c2410c" fillOpacity="0.28" />
        <path d="M37.5 51L49.5 39V44.5C49.5 48.09 46.59 51 43 51H37.5Z" fill="#f97316" fillOpacity="0.45" />
        <g transform="rotate(42 46.5 29)">
          <rect x="42.2" y="13" width="9" height="29" rx="3.2" fill="#1e1b4b" fillOpacity="0.28" transform="translate(2 2.2)" />
          <rect x="42.2" y="13" width="9" height="26.5" rx="3.2" fill={`url(#${uid}-pen)`} />
          <rect x="42.2" y="13" width="9" height="5" rx="2.2" fill="#fb7185" />
          <rect x="42.2" y="17.2" width="9" height="3" fill={`url(#${uid}-metal)`} />
          <rect x="44.2" y="20.2" width="2.1" height="16.5" rx="1" fill="#ffffff" fillOpacity="0.38" />
          <path d="M42.2 36.8H51.2L46.7 45.2L42.2 36.8Z" fill="#fde68a" />
          <path d="M44.9 41.8H48.5L46.7 45.2L44.9 41.8Z" fill="#1e1b4b" />
        </g>
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <defs>
        <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>
        <radialGradient id={`${uid}-ao`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1e1b4b" stopOpacity="0.52" />
          <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-edge`} x1="6" y1="13" x2="58" y2="55" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={`${uid}-cube`} x1="6" y1="7" x2="58" y2="51" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ddd6fe" />
          <stop offset="18%" stopColor="#a78bfa" />
          <stop offset="56%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#3730a3" />
        </linearGradient>
        <linearGradient id={`${uid}-shield`} x1="20" y1="16" x2="44" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#e0e7ff" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="56.5" rx="23.5" ry="4.5" fill={`url(#${uid}-ao)`} filter={`url(#${uid}-soft)`} />
      <rect x="7" y="13.5" width="50" height="41" rx="14" fill={`url(#${uid}-edge)`} />
      <rect x="7" y="8" width="50" height="41" rx="14" fill={`url(#${uid}-cube)`} />
      <path d="M18 9.6H46C50.6 9.6 54.4 12.2 55.6 16.5C43 13 21 14 8.5 19.2C9.5 13 13.2 9.6 18 9.6Z" fill="#ffffff" fillOpacity="0.34" />
      <path d="M32 16.5L45 22V30.8C45 38 39.4 44.3 32 46.2C24.6 44.3 19 38 19 30.8V22L32 16.5Z" fill="#1e1b4b" fillOpacity="0.32" transform="translate(0 1.8)" />
      <path d="M32 16.5L45 22V30.8C45 38 39.4 44.3 32 46.2C24.6 44.3 19 38 19 30.8V22L32 16.5Z" fill={`url(#${uid}-shield)`} />
      <path d="M27.4 30.6L30.8 34L37.4 27.2" stroke="#4338ca" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
