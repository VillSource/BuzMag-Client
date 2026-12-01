import {
  UserManager,
  type UserManagerSettings,
  WebStorageStateStore,
} from "oidc-client-ts"

const DEFAULT_AUTHORITY = "https://localhost:7030"
const DEFAULT_CLIENT_ID = "buzmag"
const DEFAULT_SCOPE = "openid profile email roles offline_access"
const DEFAULT_EXPIRING_NOTIFICATION_SECONDS = 60

function normalizeRedirectUri(raw: string): string {
  try {
    return new URL(raw).href
  } catch {
    return raw
  }
}

function getClientBaseRedirectUri(): string {
  const basePath = import.meta.env.BASE_URL || "/"
  const normalizedBase = basePath.endsWith("/") ? basePath : `${basePath}/`
  return new URL(normalizedBase, window.location.origin).href
}

function parsePositiveSeconds(raw: string | undefined, fallback: number) {
  if (!raw) {
    return fallback
  }
  const parsed = Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const resolvedRedirectUri = import.meta.env.VITE_OIDC_REDIRECT_URI
  ? normalizeRedirectUri(import.meta.env.VITE_OIDC_REDIRECT_URI)
  : getClientBaseRedirectUri()

export const oidcConfig = {
  authority: import.meta.env.VITE_OIDC_AUTHORITY || DEFAULT_AUTHORITY,
  metadataUrl: import.meta.env.VITE_OIDC_METADATA_URL || undefined,
  clientId: import.meta.env.VITE_OIDC_CLIENT_ID || DEFAULT_CLIENT_ID,
  redirectUri: resolvedRedirectUri,
  postLogoutRedirectUri: import.meta.env.VITE_OIDC_POST_LOGOUT_REDIRECT_URI
    ? normalizeRedirectUri(import.meta.env.VITE_OIDC_POST_LOGOUT_REDIRECT_URI)
    : resolvedRedirectUri,
  scope: import.meta.env.VITE_OIDC_SCOPE || DEFAULT_SCOPE,
  expiringNotificationSeconds: parsePositiveSeconds(
    import.meta.env.VITE_OIDC_EXPIRING_NOTIFICATION_SECONDS,
    DEFAULT_EXPIRING_NOTIFICATION_SECONDS
  ),
} as const

export function createUserManagerSettings(): UserManagerSettings {
  return {
    authority: oidcConfig.authority,
    metadataUrl: oidcConfig.metadataUrl,
    client_id: oidcConfig.clientId,
    redirect_uri: oidcConfig.redirectUri,
    post_logout_redirect_uri: oidcConfig.postLogoutRedirectUri,
    response_type: "code",
    scope: oidcConfig.scope,
    automaticSilentRenew: true,
    accessTokenExpiringNotificationTimeInSeconds:
      oidcConfig.expiringNotificationSeconds,
    loadUserInfo: true,
    filterProtocolClaims: true,
    monitorSession: false,
    userStore: new WebStorageStateStore({ store: window.localStorage }),
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  }
}

export const userManager = new UserManager(createUserManagerSettings())

let inFlightTokenRefresh: Promise<string | null> | null = null

export async function getAccessToken(): Promise<string | null> {
  const user = await userManager.getUser()
  if (!user) {
    return null
  }

  const isNearExpiry =
    user.expired ||
    (user.expires_in !== undefined &&
      user.expires_in <= oidcConfig.expiringNotificationSeconds)

  if (!isNearExpiry) {
    return user.access_token
  }

  if (!user.refresh_token) {
    return user.expired ? null : user.access_token
  }

  if (!inFlightTokenRefresh) {
    inFlightTokenRefresh = userManager
      .signinSilent()
      .then((refreshed) => refreshed?.access_token ?? null)
      .catch(() => (user.expired ? null : user.access_token))
      .finally(() => {
        inFlightTokenRefresh = null
      })
  }

  return inFlightTokenRefresh
}
