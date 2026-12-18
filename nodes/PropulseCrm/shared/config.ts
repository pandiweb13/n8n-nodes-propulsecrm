// Single place for the PropulseCRM addresses. They are public and contain no secret.
// Never publish the package with test hosts: scripts/check-release.mjs stops the release.
export const APP_ORIGIN = 'https://devapp.propulsecrm.fr';
export const API_ORIGIN = 'https://api-preprod.propulsecrm.fr';

export const API_BASE_URL = `${API_ORIGIN}/connect/v1`;

// Public OAuth client (RFC 6749, section 2.1): it has no secret. PKCE S256 protects the exchange.
export const OAUTH_CLIENT_ID = 'n8n';
