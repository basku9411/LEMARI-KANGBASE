// Google Drive OAuth callback endpoint alias.
// Delegates directly to drive-oauth-callback.js so token exchange, AES-256-GCM storage,
// folder initialization, and popup/same-tab redirect handling remain identical.
export { default } from './drive-oauth-callback.js';
