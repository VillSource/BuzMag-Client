/**
 * Runtime configuration for the BuzMag shell.
 *
 * Everything is env-driven so the same build can run against the bundled
 * data-driven mock backend (default) or a real enterprise API without code edits.
 */
const readEnv = (key: keyof ImportMetaEnv, fallback = ''): string => {
  const value = import.meta.env[key];
  return typeof value === 'string' && value.length > 0 ? value : fallback;
};

export const RUNTIME_CONFIG = {
  useMockApi: readEnv('VITE_USE_MOCK_API', 'true') !== 'false',
  apiBaseUrl: readEnv('VITE_API_BASE_URL', ''),
  authMode: (readEnv('VITE_AUTH_MODE', 'mock') === 'oidc' ? 'oidc' : 'mock') as 'mock' | 'oidc',
  oidc: {
    authority: readEnv('VITE_OIDC_AUTHORITY', ''),
    clientId: readEnv('VITE_OIDC_CLIENT_ID', ''),
    scope: readEnv('VITE_OIDC_SCOPE', 'openid profile email'),
  },
  enableDemoStream: readEnv('VITE_ENABLE_DEMO_STREAM', 'true') !== 'false',
} as const;

export const isOidcConfigured = (): boolean =>
  RUNTIME_CONFIG.authMode === 'oidc' &&
  RUNTIME_CONFIG.oidc.authority.length > 0 &&
  RUNTIME_CONFIG.oidc.clientId.length > 0;

/**
 * Domain APIs (Chat, Files, Realtime, Presence, Identity) connect to the real
 * backend whenever OIDC is configured or `VITE_USE_MOCK_API=false`, while
 * pure mock mode (`VITE_AUTH_MODE=mock` + `VITE_USE_MOCK_API=true`) stays offline-capable.
 */
export const useMockDomainApis = (): boolean =>
  RUNTIME_CONFIG.useMockApi && !isOidcConfigured();
