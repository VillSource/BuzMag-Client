export const RETURN_URL_STORAGE_KEY = 'buzmag.auth.returnUrl';

const OIDC_CALLBACK_PARAMS = ['code', 'error', 'id_token', 'session_state'] as const;

export function getCurrentRelativeUrl(): string {
  if (typeof window === 'undefined') return '/';
  return window.location.pathname + window.location.search + window.location.hash;
}

export function hasOidcAuthParams(
  search = typeof window !== 'undefined' ? window.location.search : '',
  hash = typeof window !== 'undefined' ? window.location.hash : '',
): boolean {
  const searchParams = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

  const hasState = searchParams.has('state') || hashParams.has('state');
  if (!hasState) return false;

  return OIDC_CALLBACK_PARAMS.some((key) => searchParams.has(key) || hashParams.has(key));
}

/**
 * Validates and normalizes a return URL so only same-origin, non-root
 * workspace deep links are persisted or restored.
 */
export function sanitizeReturnUrl(raw: string | null | undefined): string | null {
  if (typeof window === 'undefined' || !raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    if (parsed.pathname === '/' || parsed.pathname === '/index.html') return null;
    if (hasOidcAuthParams(parsed.search, parsed.hash)) return null;
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return null;
  }
}

export function saveReturnUrl(candidate?: string): string | null {
  if (typeof window === 'undefined') return null;
  if (candidate === undefined && hasOidcAuthParams()) return null;

  const target = sanitizeReturnUrl(candidate ?? getCurrentRelativeUrl());
  if (!target) return null;

  try {
    window.sessionStorage.setItem(RETURN_URL_STORAGE_KEY, target);
    return target;
  } catch {
    return null;
  }
}

export function peekReturnUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return sanitizeReturnUrl(window.sessionStorage.getItem(RETURN_URL_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function popReturnUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(RETURN_URL_STORAGE_KEY);
    if (raw === null) return null;
    window.sessionStorage.removeItem(RETURN_URL_STORAGE_KEY);
    return sanitizeReturnUrl(raw);
  } catch {
    return null;
  }
}

export function clearReturnUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(RETURN_URL_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}
