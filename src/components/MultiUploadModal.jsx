import React, { useMemo } from 'react';
import { CheckCircle2, AlertCircle, RotateCcw, X, UploadCloud, Plus, Ban, Loader2 } from 'lucide-react';
import { Vault3DIcon, resolveIconKind } from './VaultIcons3D';

function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MultiUploadModal({
  open,
  queue,
  isUploading,
  driveConnected = false,
  categoryNames,
  onAddFiles,
  onStartUpload,
  onCancelItem,
  onCancelAll,
  onRetryItem,
  onRetryAllFailed,
  onClearFinished,
  onClose,
}) {
  const stats = useMemo(() => {
    let queued = 0;
    let uploading = 0;
    let success = 0;
    let error = 0;
    let cancelled = 0;
    for (const item of queue) {
      if (item.status === 'queued') queued++;
      else if (item.status === 'uploading' || item.status === 'saving') uploading++;
      else if (item.status === 'success') success++;
      else if (item.status === 'error') error++;
      else if (item.status === 'cancelled') cancelled++;
    }
    return { total: queue.length, queued, uploading, success, error, cancelled };
  }, [queue]);

  if (!open) return null;

  const canClose = !isUploading;
  const hasRetryable = stats.error > 0 || stats.cancelled > 0;

  return (
    <div className="modal-backdrop upload-queue-backdrop" onClick={() => canClose && onClose()}>
      <section
        className="modal upload-queue-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Unggah banyak file"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="upload-queue-head">
          <div>
            <h3>Unggah File ke {driveConnected ? 'Google Drive Pribadi' : 'Brankas'}</h3>
            <p className="upload-queue-sub">
              {stats.total === 0
                ? 'Pilih satu atau banyak file dari HP maupun komputer.'
                : `${stats.total} file dipilih · ${stats.success} berhasil · ${stats.error} gagal`}
              {driveConnected && ' · Kompresi lossless & verifikasi SHA-256 aktif'}
            </p>
          </div>
          <button
            type="button"
            className="modal-x upload-queue-close"
            onClick={onClose}
            disabled={!canClose}
            title={canClose ? 'Tutup' : 'Tunggu atau batalkan unggahan terlebih dahulu'}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <div className="upload-summary-pills">
          <span className="summary-chip is-total">Total: {stats.total}</span>
          {stats.queued > 0 && <span className="summary-chip is-queued">Menunggu: {stats.queued}</span>}
          <span className="summary-chip is-success">Berhasil: {stats.success}</span>
          <span className="summary-chip is-error">Gagal: {stats.error}</span>
          {stats.cancelled > 0 && <span className="summary-chip is-cancelled">Dibatalkan: {stats.cancelled}</span>}
        </div>

        <div className="upload-queue-list">
          {queue.length === 0 ? (
            <label className="upload-dropzone">
              <UploadCloud size={34} />
              <b>Pilih satu atau banyak file</b>
              <span>Foto, video, PDF, dokumen (maks. 100 MB per file)</span>
              <input type="file" multiple onChange={onAddFiles} />
            </label>
          ) : (
            queue.map((item) => {
              const kind = resolveIconKind({
                category: item.category,
                mimeType: item.mimeType,
                name: item.name,
              });
              const catLabel = categoryNames[item.category] || item.category;
              return (
                <article key={item.id} className={`upload-queue-row is-${item.status}`}>
                  <div className="upload-row-icon">
                    <Vault3DIcon kind={kind} size={38} />
                  </div>

                  <div className="upload-row-body">
                    <div className="upload-row-top">
                      <b title={item.name}>{item.name}</b>
                      <span className="upload-row-meta">
                        {formatBytes(item.size)} · {catLabel}
                      </span>
                    </div>

                    {(item.status === 'uploading' || item.status === 'saving') && (
                      <div className="upload-progress-wrap">
                        <div className="upload-progress-track">
                          <div className="upload-progress-fill" style={{ width: `${item.progress}%` }} />
                        </div>
                        <span className="upload-progress-pct">
                          {item.status === 'saving' ? 'Menyimpan...' : `${item.progress}%`}
                        </span>
                      </div>
                    )}

                    {item.status === 'queued' && (
                      <span className="upload-status-text is-queued">Siap diunggah</span>
                    )}
                    {item.status === 'success' && (
                      <span className="upload-status-text is-success">
                        <CheckCircle2 size={14} />{' '}
                        {item.storageProvider === 'google-drive'
                          ? item.bytesSaved > 0
                            ? `Tersimpan di Drive (hemat ${formatBytes(item.bytesSaved)}, SHA-256 terverifikasi)`
                            : 'Tersimpan di Drive (SHA-256 terverifikasi)'
                          : 'Berhasil tersimpan'}
                      </span>
                    )}
                    {item.status === 'cancelled' && (
                      <span className="upload-status-text is-cancelled">
                        <Ban size={14} /> Dibatalkan
                      </span>
                    )}
                    {item.status === 'error' && (
                      <span className="upload-status-text is-error">
                        <AlertCircle size={14} /> {item.error || 'Gagal mengunggah'}
                      </span>
                    )}
                  </div>

                  <div className="upload-row-actions">
                    {(item.status === 'queued' || item.status === 'uploading') && (
                      <button
                        type="button"
                        className="queue-btn is-cancel"
                        onClick={() => onCancelItem(item.id)}
                        title={item.status === 'uploading' ? 'Batalkan unggahan' : 'Hapus dari daftar'}
                        aria-label={item.status === 'uploading' ? `Batalkan ${item.name}` : `Hapus ${item.name} dari daftar`}
                      >
                        <X size={15} />
                        <span>Batal</span>
                      </button>
                    )}
                    {(item.status === 'error' || item.status === 'cancelled') && (
                      <button
                        type="button"
                        className="queue-btn is-retry"
                        onClick={() => onRetryItem(item.id)}
                        disabled={isUploading}
                        title="Coba unggah ulang file ini"
                        aria-label={`Coba ulang ${item.name}`}
                      >
                        <RotateCcw size={14} />
                        <span>Coba Ulang</span>
                      </button>
                    )}
                    {item.status === 'saving' && (
                      <span className="queue-spinner" aria-label="Menyimpan">
                        <Loader2 size={16} className="spin" />
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="upload-queue-footer">
          <label className={`secondary-btn upload-add-more ${isUploading ? 'is-busy' : ''}`}>
            <Plus size={16} /> Tambah File
            <input type="file" multiple disabled={isUploading} onChange={onAddFiles} />
          </label>

          <div className="upload-footer-actions">
            {isUploading ? (
              <button type="button" className="queue-danger-btn" onClick={onCancelAll}>
                <Ban size={15} /> Batalkan Semua
              </button>
            ) : (
              <>
                {stats.success > 0 && stats.queued === 0 && !hasRetryable && (
                  <button type="button" className="secondary-btn" onClick={onClearFinished}>
                    Bersihkan
                  </button>
                )}
                {hasRetryable && (
                  <button type="button" className="secondary-btn" onClick={onRetryAllFailed}>
                    <RotateCcw size={15} /> Coba Ulang Gagal ({stats.error + stats.cancelled})
                  </button>
                )}
                {stats.queued > 0 ? (
                  <button type="button" className="upload-btn" onClick={onStartUpload}>
                    <UploadCloud size={16} /> Unggah ({stats.queued} File)
                  </button>
                ) : (
                  <button type="button" className="upload-btn" onClick={onClose}>
                    Selesai
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
