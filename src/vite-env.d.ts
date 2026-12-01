/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_REALTIME_HUB_PATH?: string
  readonly VITE_OIDC_AUTHORITY?: string
  readonly VITE_OIDC_METADATA_URL?: string
  readonly VITE_OIDC_CLIENT_ID?: string
  readonly VITE_OIDC_REDIRECT_URI?: string
  readonly VITE_OIDC_POST_LOGOUT_REDIRECT_URI?: string
  readonly VITE_OIDC_SCOPE?: string
  readonly VITE_OIDC_EXPIRING_NOTIFICATION_SECONDS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
