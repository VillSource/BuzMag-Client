import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AuthProvider as OidcAuthProvider, useAuth } from 'react-oidc-context';
import { WebStorageStateStore } from 'oidc-client-ts';
import { isOidcConfigured, RUNTIME_CONFIG } from '@/core/utils/env';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { clearReturnUrl, saveReturnUrl } from '@/core/utils/auth-return-url';

const MOCK_SIGNED_OUT_KEY = 'buzmag.mock.signedOut';

function isMockSignedOut(): boolean {
  try {
    return window.sessionStorage.getItem(MOCK_SIGNED_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

function setMockSignedOut(signedOut: boolean): void {
  try {
    if (signedOut) {
      window.sessionStorage.setItem(MOCK_SIGNED_OUT_KEY, '1');
    } else {
      window.sessionStorage.removeItem(MOCK_SIGNED_OUT_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

export interface ShellAuth {
  isLoading: boolean;
  isAuthenticated: boolean;
  activeNavigator: string | undefined;
  signinRedirect: () => Promise<void>;
  signoutRedirect: () => Promise<void>;
}

const ShellAuthContext = createContext<ShellAuth | null>(null);

export function useShellAuth(): ShellAuth {
  const value = useContext(ShellAuthContext);
  if (!value) throw new Error('useShellAuth must be used inside <AppAuthProvider>');
  return value;
}

function MockAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ isLoading: true, isAuthenticated: false });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setState({ isLoading: false, isAuthenticated: !isMockSignedOut() });
    }, 380);
    return () => window.clearTimeout(timer);
  }, []);

  const signinRedirect = useCallback(async () => {
    saveReturnUrl();
    await new Promise((resolve) => window.setTimeout(resolve, 520));
    setMockSignedOut(false);
    setState({ isLoading: false, isAuthenticated: true });
  }, []);

  const signoutRedirect = useCallback(async () => {
    clearReturnUrl();
    setMockSignedOut(true);
    useShellConfigStore.getState().resetSession();
    window.history.replaceState(window.history.state, document.title, '/');
    setState({ isLoading: false, isAuthenticated: false });
  }, []);

  const value = useMemo<ShellAuth>(
    () => ({
      isLoading: state.isLoading,
      isAuthenticated: state.isAuthenticated,
      activeNavigator: undefined,
      signinRedirect,
      signoutRedirect,
    }),
    [state.isLoading, state.isAuthenticated, signinRedirect, signoutRedirect],
  );

  return <ShellAuthContext.Provider value={value}>{children}</ShellAuthContext.Provider>;
}

function OidcAuthBridge({ children }: { children: ReactNode }) {
  const auth = useAuth();

  const value = useMemo<ShellAuth>(
    () => ({
      isLoading: auth.isLoading,
      isAuthenticated: auth.isAuthenticated,
      activeNavigator: auth.activeNavigator,
      signinRedirect: async () => {
        saveReturnUrl();
        await auth.signinRedirect();
      },
      signoutRedirect: async () => {
        clearReturnUrl();
        useShellConfigStore.getState().resetSession();
        await auth.signoutRedirect();
      },
    }),
    [auth],
  );

  return <ShellAuthContext.Provider value={value}>{children}</ShellAuthContext.Provider>;
}

/**
 * Auth boundary. OIDC (PKCE, sessionStorage, silent renew) is used when a real
 * IdP is configured; otherwise a local demo session keeps the shell runnable.
 */
export function AppAuthProvider({ children }: { children: ReactNode }) {
  if (isOidcConfigured()) {
    return (
      <OidcAuthProvider
        authority={RUNTIME_CONFIG.oidc.authority}
        client_id={RUNTIME_CONFIG.oidc.clientId}
        redirect_uri={window.location.origin + '/'}
        post_logout_redirect_uri={window.location.origin + '/'}
        scope={RUNTIME_CONFIG.oidc.scope}
        userStore={new WebStorageStateStore({ store: window.sessionStorage })}
        automaticSilentRenew
        loadUserInfo
        onSigninCallback={() => {
          // OIDC redirects back to the SPA root; strip the authorization response
          // so the router starts from a clean, tenant-free URL before returnUrl restores.
          window.history.replaceState(window.history.state, document.title, '/');
        }}
      >
        <OidcAuthBridge>{children}</OidcAuthBridge>
      </OidcAuthProvider>
    );
  }

  return <MockAuthProvider>{children}</MockAuthProvider>;
}
