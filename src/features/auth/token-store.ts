import { useSyncExternalStore } from "react";

import { client as baseClient } from "@/api/.kubb/client";
import { refreshJwtTokens } from "@/api/clients/refreshJwtTokens";
import { API_BASE_URL } from "@/config";

/**
 * Token store for JWT authentication.
 *
 * - `accessToken` lives in React state (module-level store) so the UI can react
 *   to sign-in / sign-out / refresh without a full page reload.
 * - `refreshToken` is persisted in `localStorage` so a page reload can restore
 *   the session.
 *
 * `refresh()` uses a single shared in-flight promise so concurrent 401s trigger
 * only one refresh request (token rotation is handled by the API).
 */

const REFRESH_STORAGE_KEY = "buzmag.refreshToken";
const REFRESH_EXPIRY_STORAGE_KEY = "buzmag.refreshTokenExpiry";
const TENANT_STORAGE_KEY = "buzmag.tenant";

/** A bare client (no auth, no refresh-retry) used only to call the refresh endpoint. */
const refreshClient = baseClient.createClient({ baseURL: API_BASE_URL });

let accessToken: string | null = null;
let accessTokenExpiresAt: string | null = null;
let refreshInFlight: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

const BUFFER_MS = 5000; // 5-second buffer before expiry

function notify(): void {
  for (const listener of listeners) listener();
}

function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_STORAGE_KEY);
}

function getRefreshTokenExpiry(): string | null {
  return localStorage.getItem(REFRESH_EXPIRY_STORAGE_KEY);
}

function isRefreshTokenValid(): boolean {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const expiry = getRefreshTokenExpiry();
  if (expiry) {
    const expiryTime = new Date(expiry).getTime();
    if (!isNaN(expiryTime)) {
      return expiryTime > Date.now();
    }
  }

  // Fallback: decode JWT exp if available
  try {
    const parts = refreshToken.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (typeof payload.exp === "number") {
        return payload.exp * 1000 > Date.now();
      }
    }
  } catch {
    // Ignore decode error
  }

  return false;
}

function isAccessTokenValid(): boolean {
  if (!accessToken) return false;

  if (accessTokenExpiresAt) {
    const expiryTime = new Date(accessTokenExpiresAt).getTime();
    if (!isNaN(expiryTime) && expiryTime <= Date.now() + BUFFER_MS) {
      return false;
    }
  }

  // Fallback: decode JWT exp if available
  try {
    const parts = accessToken.split(".");
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      if (typeof payload.exp === "number") {
        return payload.exp * 1000 > Date.now() + BUFFER_MS;
      }
    }
  } catch {
    // Ignore decode error
  }

  return true;
}

function getTenant(): string {
  return localStorage.getItem(TENANT_STORAGE_KEY)?.trim() || "root";
}

function setTokens(
  access: string,
  refresh: string,
  refreshExpiresAt?: string | null,
  accessExpiresAt?: string | null,
): void {
  accessToken = access;
  accessTokenExpiresAt = accessExpiresAt ?? null;
  localStorage.setItem(REFRESH_STORAGE_KEY, refresh);
  if (refreshExpiresAt) {
    localStorage.setItem(REFRESH_EXPIRY_STORAGE_KEY, refreshExpiresAt);
  }
  notify();
}

function clearTokens(): void {
  accessToken = null;
  accessTokenExpiresAt = null;
  localStorage.removeItem(REFRESH_STORAGE_KEY);
  localStorage.removeItem(REFRESH_EXPIRY_STORAGE_KEY);
  notify();
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken || !isRefreshTokenValid()) {
    clearTokens();
    return false;
  }

  try {
    const { data } = await refreshJwtTokens({
      client: refreshClient,
      headers: { tenant: getTenant() },
      body: { token: accessToken, refreshToken },
      throwOnError: true,
    });
    // The API rotates both tokens on refresh.
    setTokens(data.token, data.refreshToken, data.refreshTokenExpiryTime);
    return true;
  } catch {
    // Refresh token is invalid or expired -> force the user to sign in again.
    clearTokens();
    return false;
  }
}

async function ensureAccessToken(): Promise<string | null> {
  if (isAccessTokenValid()) {
    return accessToken;
  }

  if (!isRefreshTokenValid()) {
    clearTokens();
    return null;
  }

  const success = await tokenStore.refresh();
  if (success && isAccessTokenValid()) {
    return accessToken;
  }

  clearTokens();
  return null;
}

export const tokenStore = {
  getAccessToken: () => accessToken,
  getRefreshToken,
  getRefreshTokenExpiry,
  isRefreshTokenValid,
  isAccessTokenValid,
  ensureAccessToken,
  getTenant,
  setTokens,
  clear: clearTokens,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  /** Exchanges the current tokens for a fresh pair. Safe to call concurrently. */
  refresh: (): Promise<boolean> => {
    refreshInFlight ??= doRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  },
};

/** Reactive hook — re-renders components when the access token changes. */
export function useAccessToken(): string | null {
  return useSyncExternalStore(tokenStore.subscribe, tokenStore.getAccessToken);
}
