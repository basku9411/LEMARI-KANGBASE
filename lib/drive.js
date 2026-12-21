// Unified Google Drive integration module.
// Re-exports the active OAuth, encrypted token, upload/download, and lossless compression helpers
// from the single source of truth so all legacy and current imports share the exact same logic.
export {
  GOOGLE_DRIVE_SCOPES,
  resolveDriveRedirectUri,
  getGoogleOAuthConfig,
  getMissingDriveEnvVars,
  isDriveOAuthConfigured,
  drivePrivateDocRef,
  getStoredDriveConnection,
  saveDriveConnection,
  getDriveAccessToken,
  ensureAmanAjaDriveFolder,
  uploadBufferToDrive,
  createDriveResumableSession,
  downloadDriveFileBuffer,
} from './googleDrive.js';

export {
  encryptSecretForUser,
  decryptSecretForUser,
  signDownloadTicket,
  verifyDownloadTicket,
  sha256Hex,
  md5Hex,
} from './crypto.js';

export {
  compressLosslessIfSmaller,
  decompressLossless,
  decompressAndVerifySha256,
} from './compression.js';
