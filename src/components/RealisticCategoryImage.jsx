import React, { useState } from 'react';
import { Image as ImageIcon, Video, FileText, CreditCard, Link as LinkIcon, StickyNote, Folder } from 'lucide-react';
import photoCardImg from '../assets/images/card_foto_gambar_1797944155246.jpg';
import videoCardImg from '../assets/images/card_video_cinema_1797944156366.jpg';
import documentCardImg from '../assets/images/card_dokumen_kerja_1797944155176.jpg';
import identityCardImg from '../assets/images/card_ktp_identitas_1797944155211.jpg';
import linkCardImg from '../assets/images/card_koleksi_tautan_1797944156634.jpg';
import noteCardImg from '../assets/images/card_catatan_pribadi_1797944156274.jpg';

const CATEGORY_MEDIA = {
  photo: { src: photoCardImg, alt: 'Lensa kamera dan cetakan foto arsip', icon: ImageIcon },
  video: { src: videoCardImg, alt: 'Lensa sinema dan papan clapper film', icon: Video },
  document: { src: documentCardImg, alt: 'Tumpukan dokumen kertas dan map linen', icon: FileText },
  identity: { src: identityCardImg, alt: 'Dompet paspor kulit dan tempat kartu logam', icon: CreditCard },
  link: { src: linkCardImg, alt: 'Ponsel di duduk aluminium dan kacamata di meja kerja', icon: LinkIcon },
  note: { src: noteCardImg, alt: 'Buku catatan sampul linen dan pulpen kuningan', icon: StickyNote },
};

export function RealisticCategoryImage({ kind = 'document', className = '' }) {
  const [failed, setFailed] = useState(false);
  const entry = CATEGORY_MEDIA[kind] || CATEGORY_MEDIA.document;
  const FallbackIcon = entry.icon;

  if (failed || !entry.src) {
    return (
      <div className={`real-card-fallback ${className}`} aria-hidden="true">
        <FallbackIcon size={24} strokeWidth={1.7} />
      </div>
    );
  }

  return (
    <img
      src={entry.src}
      alt={entry.alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`real-card-photo ${className}`}
    />
  );
}

export function RealisticFolderVisual({ compact = false }) {
  return (
    <div className={`real-folder-visual${compact ? ' is-compact' : ''}`} aria-hidden="true">
      <div className="real-folder-tab" />
      <div className="real-folder-body">
        <Folder size={compact ? 18 : 22} strokeWidth={1.65} />
      </div>
    </div>
  );
}
