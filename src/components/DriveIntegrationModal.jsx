import React from 'react';
import {
  CheckCircle2,
  Cloud,
  HardDrive,
  Link2Off,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TestTube2,
  X,
  AlertCircle,
} from 'lucide-react';
import { Vault3DIcon, resolveIconKind } from './VaultIcons3D';

function formatBytes(bytes) {
  const num = Number(bytes || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export function DriveIntegrationModal({
  open,
  driveStatus,
  driveBusy,
  migrationData,
  migrationState,
  onClose,
  onConnectDrive,
  onDisconnectDrive,
  onRefreshMigration,
  onTestOneMigration,
  onStartOrResumeMigration,
  onPauseMigration,
  onRetryFailedMigration,
  onMigrateSingleItem,
}) {
  if (!open) return null;

  const stats = migrationData?.stats || {
    totalCloudinary: driveStatus?.stats?.cloudinaryTotal || 0,
    migrated: driveStatus?.stats?.migrated || 0,
    pending: driveStatus?.stats?.pending || 0,
    failed: driveStatus?.stats?.failed || 0,
    bytesSaved: driveStatus?.stats?.totalBytesSaved || 0,
  };
  const items = migrationData?.items || [];
  const isRunning = migrationState.running;
  const isPaused = migrationState.paused;
  const canClose = !isRunning;

  return (
    <div className="modal-backdrop upload-queue-backdrop" onClick={() => canClose && onClose()}>
      <section
        className="modal drive-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Google Drive Pribadi dan Migrasi"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="upload-queue-head">
          <div>
            <h3>Google Drive & Migrasi</h3>
            <p className="upload-queue-sub">
              Hubungkan Google Drive pribadi Anda. Token disimpan terenkripsi AES-256-GCM di server.
            </p>
          </div>
          <button
            type="button"
            className="modal-x upload-queue-close"
            onClick={onClose}
            disabled={!canClose}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <div className={`drive-status-banner ${driveStatus.needsReconnect ? 'is-reconnect' : driveStatus.connected ? 'is-connected' : 'is-disconnected'}`}>
          <div className="drive-status-icon">
            {driveStatus.needsReconnect ? <AlertCircle size={22} /> : driveStatus.connected ? <HardDrive size={22} /> : <Cloud size={22} />}
          </div>
          <div className="drive-status-text">
            <b>
              {driveStatus.needsReconnect
                ? `Koneksi Google Drive Perlu Diperbarui${driveStatus.email ? ` (${driveStatus.email})` : ''}`
                : driveStatus.connected
                  ? `Terhubung: ${driveStatus.email || 'Google Drive Pribadi'}`
                  : 'Google Drive Belum Terhubung'}
            </b>
            <small>
              {driveStatus.needsReconnect
                ? `Token Google Drive dicabut atau kedaluwarsa${driveStatus.reconnectReason ? ` (${driveStatus.reconnectReason})` : ''}. Hubungkan kembali agar unggahan & file Drive tetap aktif.`
                : driveStatus.connected
                  ? 'Unggahan baru otomatis masuk ke folder AMAN AJA di Google Drive Anda dengan kompresi lossless & SHA-256.'
                  : driveStatus.configured === false
                    ? 'Variabel GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / DRIVE_TOKEN_ENCRYPTION_KEY belum diatur di server.'
                    : 'Unggahan saat ini masih memakai Cloudinary sampai Anda menghubungkan Google Drive.'}
            </small>
          </div>
          <div className="drive-status-actions">
            {driveStatus.needsReconnect ? (
              <div className="drive-action-pair">
                <button
                  type="button"
                  className="upload-btn"
                  disabled={driveBusy || isRunning}
                  onClick={() => onConnectDrive(true)}
                >
                  {driveBusy ? <Loader2 size={15} className="spin" /> : <HardDrive size={15} />}
                  <span>Hubungkan Kembali</span>
                </button>
                <button
                  type="button"
                  className="queue-danger-btn"
                  disabled={driveBusy || isRunning}
                  onClick={onDisconnectDrive}
                >
                  <Link2Off size={15} /> Putuskan Koneksi
                </button>
              </div>
            ) : driveStatus.connected ? (
              <button
                type="button"
                className="queue-danger-btn"
                disabled={driveBusy || isRunning}
                onClick={onDisconnectDrive}
              >
                <Link2Off size={15} /> Putuskan Koneksi
              </button>
            ) : (
              <button
                type="button"
                className="upload-btn"
                disabled={driveBusy}
                onClick={() => onConnectDrive(false)}
              >
                {driveBusy ? <Loader2 size={15} className="spin" /> : <HardDrive size={15} />}
                <span>Hubungkan Google Drive</span>
              </button>
            )}
          </div>
        </div>

        <div className="drive-stats-grid">
          <div className="drive-stat-card">
            <small>File Cloudinary</small>
            <b>{stats.totalCloudinary}</b>
          </div>
          <div className="drive-stat-card is-success">
            <small>Sudah di Drive</small>
            <b>{stats.migrated}</b>
          </div>
          <div className="drive-stat-card is-pending">
            <small>Belum Migrasi</small>
            <b>{stats.pending}</b>
          </div>
          <div className="drive-stat-card is-error">
            <small>Gagal</small>
            <b>{stats.failed}</b>
          </div>
          <div className="drive-stat-card is-saved">
            <small>Hemat Kompresi</small>
            <b>{formatBytes(stats.bytesSaved)}</b>
          </div>
        </div>

        <div className="drive-safety-note">
          <ShieldCheck size={16} />
          <span>
            Cadangan Cloudinary tetap dipertahankan dan tidak pernah dihapus selama migrasi. Hasil unduhan diverifikasi SHA-256.
          </span>
        </div>

        {driveStatus.connected && !driveStatus.needsReconnect && (
          <div className="drive-migration-controls">
            {!isRunning ? (
              <>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={driveBusy || stats.pending === 0}
                  onClick={onTestOneMigration}
                >
                  <TestTube2 size={15} /> Uji Migrasi 1 File
                </button>
                <button
                  type="button"
                  className="upload-btn"
                  disabled={driveBusy || stats.pending === 0}
                  onClick={onStartOrResumeMigration}
                >
                  <Play size={15} /> {isPaused || stats.migrated > 0 ? 'Lanjutkan Migrasi' : 'Mulai Migrasi'} ({stats.pending})
                </button>
                {stats.failed > 0 && (
                  <button
                    type="button"
                    className="queue-btn is-retry"
                    disabled={driveBusy}
                    onClick={onRetryFailedMigration}
                  >
                    <RotateCcw size={14} /> Ulangi Gagal ({stats.failed})
                  </button>
                )}
                <button
                  type="button"
                  className="queue-btn"
                  disabled={driveBusy}
                  onClick={onRefreshMigration}
                  title="Muat ulang daftar migrasi"
                >
                  <RefreshCw size={14} />
                </button>
              </>
            ) : (
              <button type="button" className="queue-danger-btn" onClick={onPauseMigration}>
                <Pause size={15} /> Jeda Migrasi ({migrationState.processed}/{migrationState.total})
              </button>
            )}
          </div>
        )}

        {migrationState.lastMessage && (
          <div className="drive-last-message">
            {migrationState.lastMessage}
          </div>
        )}

        <div className="upload-queue-list drive-migration-list">
          {items.length === 0 ? (
            <div className="drive-empty-note">
              Tidak ada file Cloudinary yang perlu dimigrasi.
            </div>
          ) : (
            items.map((item) => {
              const isCurrent = migrationState.currentItemId === item.id;
              const kind = resolveIconKind({
                category: item.category,
                mimeType: item.mimeType,
                name: item.name,
              });
              return (
                <article
                  key={item.id}
                  className={`upload-queue-row is-${item.migrationStatus === 'migrated' ? 'success' : item.migrationStatus === 'failed' ? 'error' : 'queued'}`}
                >
                  <div className="upload-row-icon">
                    <Vault3DIcon kind={kind} size={34} />
                  </div>
                  <div className="upload-row-body">
                    <div className="upload-row-top">
                      <b title={item.name}>{item.name}</b>
                      <span className="upload-row-meta">
                        {formatBytes(item.originalSize || item.size)}
                        {item.compression && item.compression !== 'none'
                          ? ` → ${formatBytes(item.storedSize)} (${item.compression.toUpperCase()} hemat ${formatBytes(item.bytesSaved)})`
                          : item.migrationStatus === 'migrated'
                            ? ' · Tanpa kompresi (asli lebih hemat)'
                            : ''}
                      </span>
                    </div>
                    {isCurrent ? (
                      <span className="upload-status-text is-queued">
                        <Loader2 size={13} className="spin" /> Memindahkan & memverifikasi SHA-256...
                      </span>
                    ) : item.migrationStatus === 'migrated' ? (
                      <span className="upload-status-text is-success">
                        <CheckCircle2 size={13} /> Di Drive · SHA-256: {item.sha256 ? `${item.sha256.slice(0, 12)}…` : 'terverifikasi'}
                      </span>
                    ) : item.migrationStatus === 'failed' ? (
                      <span className="upload-status-text is-error">
                        <AlertCircle size={13} /> {item.migrationError || 'Gagal bermigrasi'}
                      </span>
                    ) : (
                      <span className="upload-status-text is-queued">Cadangan Cloudinary siap dimigrasi</span>
                    )}
                  </div>
                  {driveStatus.connected && item.migrationStatus !== 'migrated' && !isCurrent && (
                    <div className="upload-row-actions">
                      <button
                        type="button"
                        className="queue-btn is-retry"
                        disabled={isRunning || driveBusy}
                        onClick={() => onMigrateSingleItem(item.id)}
                      >
                        {item.migrationStatus === 'failed' ? <RotateCcw size={13} /> : <Play size={13} />}
                        <span>{item.migrationStatus === 'failed' ? 'Ulangi' : 'Migrasi'}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
