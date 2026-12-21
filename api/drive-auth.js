// Google Drive OAuth start endpoint alias.
// Delegates directly to drive-oauth-start.js so PKCE, CSRF state, conditional prompt=consent,
// and GOOGLE_REDIRECT_URI behavior remain identical across both routes.
export { default } from './drive-oauth-start.js';
