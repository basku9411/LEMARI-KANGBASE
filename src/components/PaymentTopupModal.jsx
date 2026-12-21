import React, { useEffect, useState } from 'react';
import { X, UploadCloud, CheckCircle2, Loader2, Lock, ShieldCheck, AlertCircle, Image as ImageIcon } from 'lucide-react';

export const ADMIN_WA_NUMBER = '6282360815136';
export const ADMIN_WA_DISPLAY = '+62 823-6081-5136';

export function buildAdminWaUrl({ email = '', name = '', proofUploaded = false, fileName = '' } = {}) {
  const lines = [
    'Halo Admin AMAN AJA,',
    'Saya ingin konfirmasi pembayaran Rp50.000 untuk mengaktifkan fitur penyimpanan selamanya.',
  ];
  if (name) lines.push(`Nama: ${name}`);
  if (email) lines.push(`Email: ${email}`);
  if (proofUploaded) {
    lines.push('Bukti transaksi sudah saya unggah di aplikasi AMAN AJA.');
  } else if (fileName) {
    lines.push(`Bukti transaksi: ${fileName} (saya lampirkan di chat ini).`);
  } else {
    lines.push('Foto bukti transaksi akan saya kirim di chat ini.');
  }
  return `https://wa.me/${ADMIN_WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function PaymentTopupModal({
  open,
  onClose,
  user,
  profile,
  paymentInstructions,
  onUploadProof,
  onGoToAuth,
  onLogout,
  error,
}) {
  const [localPreviewUrl, setLocalPreviewUrl] = useState('');
  const [selectedFileName, setSelectedFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  useEffect(() => {
    if (!open) return;
    setUploadError('');
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const hasSavedProof = Boolean(profile?.paymentProofPublicId) || uploadSuccess;
  const userName = profile?.displayName || profile?.name || user?.displayName || '';
  const userEmail = user?.email || profile?.email || '';
  const waUrl = buildAdminWaUrl({
    email: userEmail,
    name: userName,
    proofUploaded: hasSavedProof,
    fileName: selectedFileName,
  });

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran foto bukti transaksi maksimal 10 MB.');
      e.target.value = '';
      return;
    }

    if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    if (String(file.type || '').startsWith('image/')) {
      setLocalPreviewUrl(URL.createObjectURL(file));
    } else {
      setLocalPreviewUrl('');
    }
    setSelectedFileName(file.name || 'bukti-transaksi.jpg');

    if (user && profile?.status === 'pending' && onUploadProof) {
      setUploading(true);
      try {
        await onUploadProof(file);
        setUploadSuccess(true);
      } catch (err) {
        setUploadError(err?.message || 'Gagal mengunggah bukti transaksi. Anda tetap bisa kirim langsung ke WA Admin.');
      } finally {
        setUploading(false);
      }
    }
    e.target.value = '';
  }

  return (
    <div className="pay-modal-backdrop" onClick={onClose}>
      <section
        className="pay-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pay-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="modal-x pay-modal-close" onClick={onClose} aria-label="Tutup">
          <X size={18} />
        </button>

        <div className="pay-modal-hero">
          <div className="pay-modal-icon" aria-hidden="true">
            <Lock size={24} />
          </div>
          <span className="pay-modal-eyebrow">AKSES PENYIMPANAN SELAMANYA</span>
          <h3 id="pay-modal-title">Aktifkan Brankas Anda</h3>
          <p className="pay-modal-desc">
            Bayar sekali saja untuk membuka semua fitur penyimpanan file, foto, video, dan dokumen selamanya.
          </p>
        </div>

        <div className="pay-price-box">
          <div className="pay-price-row">
            <span className="pay-price-label">Biaya Aktivasi</span>
            <span className="pay-price-tag">Sekali Bayar</span>
          </div>
          <div className="pay-price-value">Rp50.000</div>
          <p className="pay-price-note">
            {paymentInstructions || 'Transfer Rp50.000 lalu unggah foto bukti transaksi dan kirim konfirmasi ke WA Admin.'}
          </p>
          <div className="pay-benefit-line">
            <ShieldCheck size={15} />
            <span>Akses penuh penyimpanan AMAN AJA selamanya</span>
          </div>
        </div>

        {hasSavedProof && (
          <div className="pay-status-banner is-success" role="status">
            <CheckCircle2 size={17} />
            <span>Bukti transaksi sudah dikirim. Menunggu konfirmasi admin.</span>
          </div>
        )}

        <div className="pay-upload-section">
          <label className="pay-section-label">FOTO BUKTI TRANSAKSI</label>
          <div className="pay-proof-row">
            <label className={`pay-dropzone${localPreviewUrl ? ' has-preview' : ''}${uploading ? ' is-busy' : ''}`}>
              {localPreviewUrl ? (
                <div className="pay-preview-wrap">
                  <img src={localPreviewUrl} alt="Pratinjau bukti transaksi" />
                  <div className="pay-preview-meta">
                    <b>{selectedFileName || 'Foto terpilih'}</b>
                    <small>
                      {uploading
                        ? 'Mengunggah...'
                        : uploadSuccess
                          ? 'Tersimpan untuk admin'
                          : user && profile?.status === 'pending'
                            ? 'Ketuk untuk ganti foto'
                            : 'Siap dikirim ke WA Admin'}
                    </small>
                  </div>
                </div>
              ) : (
                <div className="pay-dropzone-empty">
                  <span className="pay-dropzone-icon">
                    {uploading ? <Loader2 size={20} className="spin" /> : hasSavedProof ? <ImageIcon size={20} /> : <UploadCloud size={20} />}
                  </span>
                  <div className="pay-dropzone-text">
                    <b>{uploading ? 'Mengunggah foto...' : hasSavedProof ? 'Ganti foto transaksi' : 'Pilih foto transaksi'}</b>
                    <small>{user && profile?.status === 'pending' ? 'JPG, PNG, atau PDF (maks. 10 MB)' : 'Pilih foto lalu kirim via WA Admin'}</small>
                  </div>
                </div>
              )}
              <input type="file" accept="image/*,.pdf" onChange={handleFileChange} disabled={uploading} />
            </label>

            <a
              className="pay-wa-triangle-btn"
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Kirim ke WA Admin (${ADMIN_WA_DISPLAY})`}
              aria-label={`Kirim foto transaksi ke WhatsApp Admin ${ADMIN_WA_DISPLAY}`}
            >
              <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
                <polygon points="5,3 25,14 5,25" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
          <div className="pay-wa-caption">
            <span>Kirim otomatis ke WhatsApp Admin</span>
            <b>{ADMIN_WA_DISPLAY}</b>
          </div>
        </div>

        {(uploadError || error) && (
          <div className="pay-status-banner is-error" role="alert">
            <AlertCircle size={16} />
            <span>{uploadError || error}</span>
          </div>
        )}

        <div className="pay-modal-footer">
          {!user ? (
            <>
              <button type="button" className="primary pay-primary-btn" onClick={onGoToAuth}>
                Daftar / Masuk Akun
              </button>
              <button type="button" className="pay-secondary-btn" onClick={onClose}>
                Tutup
              </button>
            </>
          ) : (
            <>
              <a
                className="pay-wa-full-btn"
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <polygon points="4,3 21,12 4,21" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                <span>Hubungi WA Admin</span>
              </a>
              <button type="button" className="pay-secondary-btn" onClick={onLogout}>
                Keluar
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
