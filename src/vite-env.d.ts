/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCK_API?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AUTH_MODE?: 'mock' | 'oidc';
  readonly VITE_OIDC_AUTHORITY?: string;
  readonly VITE_OIDC_CLIENT_ID?: string;
  readonly VITE_OIDC_SCOPE?: string;
  readonly VITE_ENABLE_DEMO_STREAM?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
