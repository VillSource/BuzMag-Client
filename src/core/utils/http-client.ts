import axios from 'axios';
import { User } from 'oidc-client-ts';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { RUNTIME_CONFIG } from '@/core/utils/env';

/**
 * The single HTTP entry point for every BuzMag module.
 *
 * Clean URL policy: tenant, locale and impersonation never appear in the URL.
 * They are injected here from the OIDC session + Zustand context store.
 */
export const httpClient = axios.create({
  baseURL: RUNTIME_CONFIG.apiBaseUrl || undefined,
  timeout: 30000,
  headers: { Accept: 'application/json' },
});

function readAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const { authority, clientId } = RUNTIME_CONFIG.oidc;
  if (!authority || !clientId) return null;
  try {
    const storageKey = 'oidc.user:' + authority + ':' + clientId;
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return null;
    const user = User.fromStorageString(raw);
    return user?.access_token ?? null;
  } catch {
    return null;
  }
}

httpClient.interceptors.request.use((config) => {
  const token = readAccessToken();
  if (token) {
    config.headers.Authorization = 'Bearer ' + token;
  }

  const { language, tenantId, impersonatedUserId } = useShellConfigStore.getState();

  config.headers['Accept-Language'] = language || 'en';
  if (tenantId) {
    config.headers['X-Tenant-ID'] = tenantId;
  }
  if (impersonatedUserId) {
    config.headers['X-Impersonate-User'] = impersonatedUserId;
  }
  config.headers['X-Client'] = 'buzmag-shell';

  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const scope = error.config?.url ?? 'request';
      const label = status ? 'HTTP ' + status : 'Network error';
      return Promise.reject(new Error(label + ' · ' + scope));
    }
    return Promise.reject(error instanceof Error ? error : new Error('Unexpected transport failure'));
  },
);
