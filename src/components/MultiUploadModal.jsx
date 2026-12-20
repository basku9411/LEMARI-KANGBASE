import React, { useMemo } from 'react';
import { CheckCircle2, AlertCircle, RotateCcw, X, UploadCloud, Plus, Ban, Loader2, Image as ImageIcon, Check } from 'lucide-react';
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
  targetFolderName = '',
  categoryNames,
  onAddFiles,
  onDropFiles,
  onToggleSelectItem,
  onToggleSelectAll,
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
    let queuedSelected = 0;
    let uploading = 0;
    let success = 0;
    let error = 0;
    let cancelled = 0;
    let totalBytes = 0;
    let loadedBytes = 0;
    for (const item of queue) {
      const size = Math.max(1, Number(item.size || 0));
      const isSelected = item.selected !== false;
      if (item.status !== 'cancelled' && !(item.status === 'queued' && !isSelected)) {
        totalBytes += size;
      }
      if (item.status === 'queued') {
        queued++;
        if (isSelected) queuedSelected++;
      } else if (item.status === 'uploading' || item.status === 'saving') {
        uploading++;
        loadedBytes += size * Math.min(1, Math.max(0, Number(item.progress || 0) / 100));
      } else if (item.status === 'success') {
        success++;
        loadedBytes += size;
      } else if (item.status === 'error') {
        error++;
      } else if (item.status === 'cancelled') {
        cancelled++;
      }
    }
    const overallPct = totalBytes > 0 ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100)) : 0;
    return { total: queue.length, queued, queuedSelected, uploading, success, error, cancelled, overallPct };
  }, [queue]);

  if (!open) return null;

  const canClose = !isUploading;
  const hasRetryable = stats.error > 0 || stats.cancelled > 0;
  const allQueuedSelected = stats.queued > 0 && stats.queuedSelected === stats.queued;

  function handleDrop(e) {
    e.preventDefault();
    if (isUploading) return;
    const dropped = Array.from(e.dataTransfer?.files || []);
    if (dropped.length && onDropFiles) {
      onDropFiles(dropped);
    }
  }

  return (
    <div
      className="modal-backdrop upload-queue-backdrop"
      onClick={() => canClose && onClose()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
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
                ? 'Tandai banyak foto/video dari galeri HP atau pilih dokumen sekaligus.'
                : `${stats.total} file dipilih · ${stats.success} berhasil · ${stats.error} gagal`}
              {targetFolderName ? ` · Folder: ${targetFolderName}` : ''}
              {driveConnected && ' · Kompresi lossless & SHA-256'}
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
          {stats.queued > 0 && (
            <span className="summary-chip is-queued">
              Ditandai: {stats.queuedSelected}/{stats.queued}
            </span>
          )}
          <span className="summary-chip is-success">Berhasil: {stats.success}</span>
          <span className="summary-chip is-error">Gagal: {stats.error}</span>
          {stats.cancelled > 0 && <span className="summary-chip is-cancelled">Dibatalkan: {stats.cancelled}</span>}
          {stats.queued > 1 && !isUploading && onToggleSelectAll && (
            <button
              type="button"
              className="summary-toggle-all"
              onClick={() => onToggleSelectAll(!allQueuedSelected)}
            >
              {allQueuedSelected ? 'Hapus Tanda' : 'Tandai Semua'}
            </button>
          )}
        </div>

        {stats.total > 0 && (
          <div className="upload-overall-progress" aria-label="Progres unggahan keseluruhan">
            <div className="upload-overall-meta">
              <span>Progres Keseluruhan</span>
              <b>{stats.overallPct}% ({stats.success}/{stats.total} file)</b>
            </div>
            <div className="upload-progress-track is-overall">
              <div className="upload-progress-fill" style={{ width: `${stats.overallPct}%` }} />
            </div>
          </div>
        )}

        <div className="upload-queue-list">
          {queue.length === 0 ? (
            <div className="upload-dropzone-group">
              <label className="upload-dropzone upload-dropzone-gallery">
                <ImageIcon size={34} />
                <b>Pilih Banyak dari Galeri HP</b>
                <span>Tandai banyak foto &amp; video sekaligus dari galeri Anda</span>
                <input type="file" accept="image/*,video/*" multiple onChange={onAddFiles} />
              </label>
              <label className="upload-dropzone">
                <UploadCloud size={30} />
                <b>Pilih Banyak File / Dokumen</b>
                <span>PDF, Word, ZIP, gambar, video, dan lainnya (maks. 100 MB per file)</span>
                <input type="file" multiple onChange={onAddFiles} />
              </label>
            </div>
          ) : (
            queue.map((item) => {
              const kind = resolveIconKind({
                category: item.category,
                mimeType: item.mimeType,
                name: item.name,
              });
              const catLabel = categoryNames[item.category] || item.category;
              const isSelected = item.selected !== false;
              const canToggle = item.status === 'queued' && !isUploading && Boolean(onToggleSelectItem);
              return (
                <article
                  key={item.id}
                  className={`upload-queue-row is-${item.status} ${item.status === 'queued' && !isSelected ? 'is-unchecked' : ''}`}
                >
                  {item.status === 'queued' && onToggleSelectItem && (
                    <button
                      type="button"
                      className={`upload-check-btn ${isSelected ? 'is-checked' : ''}`}
                      disabled={!canToggle}
                      onClick={() => onToggleSelectItem(item.id)}
                      aria-label={isSelected ? `Batal tandai ${item.name}` : `Tandai ${item.name}`}
                      aria-pressed={isSelected}
                    >
                      {isSelected && <Check size={13} strokeWidth={3} />}
                    </button>
                  )}

                  <div className="upload-row-icon">
                    <Vault3DIcon kind={kind} size={42} />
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
                      <span className="upload-status-text is-queued">
                        {isSelected ? 'Ditandai · Siap diunggah' : 'Tidak ditandai (dilewati)'}
                      </span>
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
          <div className="upload-add-group">
            <label className={`secondary-btn upload-add-more ${isUploading ? 'is-busy' : ''}`}>
              <ImageIcon size={15} /> Galeri
              <input type="file" accept="image/*,video/*" multiple disabled={isUploading} onChange={onAddFiles} />
            </label>
            <label className={`secondary-btn upload-add-more ${isUploading ? 'is-busy' : ''}`}>
              <Plus size={15} /> File Lain
              <input type="file" multiple disabled={isUploading} onChange={onAddFiles} />
            </label>
          </div>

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
                  <button
                    type="button"
                    className="upload-btn"
                    disabled={stats.queuedSelected === 0}
                    onClick={onStartUpload}
                  >
                    <UploadCloud size={16} /> Unggah ({stats.queuedSelected} File)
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
