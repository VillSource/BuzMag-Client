import { useEffect, useState, type ReactNode } from 'react';
import { useQueries } from '@tanstack/react-query';
import { CircleAlert, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import { ShellLogo } from '@/core/components/shell/shell-logo';
import { useShellAuth } from '@/app/providers/auth-provider';
import { SignInScreen } from '@/app/sign-in-screen';
import {
  notificationsQueryOptions,
  systemModulesQueryOptions,
  tenantConfigQueryOptions,
  userProfileQueryOptions,
  type ShellQueryContext,
} from '@/core/api/shell-queries';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { dismissSplash, setSplashStatus } from '@/core/utils/splash';
import { RUNTIME_CONFIG } from '@/core/utils/env';
import { getCurrentRelativeUrl, popReturnUrl, saveReturnUrl } from '@/core/utils/auth-return-url';

function BootstrapFrame({ message }: { message: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background">
      <ShellLogo wordmark />
      <div className="h-1 w-44 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/2 animate-shimmer rounded-full bg-[linear-gradient(90deg,transparent,var(--primary),transparent)] bg-[length:200%_100%]" />
      </div>
      <p className="text-xs text-muted-foreground">{message}</p>
    </div>
  );
}

function BootstrapError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-soft">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlert className="size-5" />
        </span>
        <h1 className="mt-3 text-base font-semibold text-foreground">{t('bootstrap.errorTitle')}</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('bootstrap.errorBody')}</p>
        <code className="mt-3 block rounded-md bg-muted p-2 text-left text-[10px] text-muted-foreground">{message}</code>
        <Button className="mt-4" size="sm" onClick={onRetry}>
          <RefreshCw />
          {t('bootstrap.retry')}
        </Button>
      </div>
    </div>
  );
}

/**
 * Stage 2–5 of the bootstrap sequence: auth gate → parallel shell queries →
 * theme/i18n/store hydration → splash dismissal.
 */
export function ShellBootstrap({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const auth = useShellAuth();

  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const demoRole = useShellConfigStore((state) => state.demoRole);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const hydrateFromBackend = useShellConfigStore((state) => state.hydrateFromBackend);
  const setStatus = useShellConfigStore((state) => state.setStatus);
  const setStoreError = useShellConfigStore((state) => state.setError);
  const hydrateNotifications = useNotificationStore((state) => state.hydrate);
  const hydrated = useShellConfigStore((state) => Boolean(state.user && state.tenant && state.modules));

  const context: ShellQueryContext = {
    tenantId,
    language,
    role: demoRole,
    impersonatedUserId,
  };

  const [profileQuery, tenantQuery, modulesQuery, notificationsQuery] = useQueries({
    queries: [
      { ...userProfileQueryOptions(context), enabled: auth.isAuthenticated },
      { ...tenantConfigQueryOptions(tenantId), enabled: auth.isAuthenticated },
      { ...systemModulesQueryOptions(tenantId, language), enabled: auth.isAuthenticated },
      { ...notificationsQueryOptions(tenantId, language), enabled: auth.isAuthenticated },
    ],
  });

  const ready = profileQuery.isSuccess && tenantQuery.isSuccess && modulesQuery.isSuccess;
  const fatalError = profileQuery.error ?? tenantQuery.error ?? modulesQuery.error;

  const [retrying, setRetrying] = useState(false);
  const [shownError, setShownError] = useState<string | null>(null);

  useEffect(() => {
    if (auth.isLoading || auth.isAuthenticated) return;
    saveReturnUrl();
    if (RUNTIME_CONFIG.authMode === 'oidc' && !auth.activeNavigator) {
      void auth.signinRedirect();
    }
  }, [auth]);

  useEffect(() => {
    if (auth.isLoading) {
      setStatus('authenticating');
      return;
    }
    if (!auth.isAuthenticated) {
      setStatus('idle');
      return;
    }
    if (ready) return;
    setStatus('loading');
  }, [auth.isLoading, auth.isAuthenticated, ready, setStatus]);

  useEffect(() => {
    if (!auth.isAuthenticated || !ready) return;
    if (!profileQuery.data || !tenantQuery.data || !modulesQuery.data) return;

    hydrateFromBackend({
      user: profileQuery.data,
      tenant: tenantQuery.data,
      modules: modulesQuery.data,
    });
    const returnUrl = popReturnUrl();
    if (returnUrl && returnUrl !== getCurrentRelativeUrl()) {
      window.history.replaceState(window.history.state, document.title, returnUrl);
    }
    setSplashStatus(t('bootstrap.ready'));
    dismissSplash();
  }, [
    auth.isAuthenticated,
    ready,
    profileQuery.data,
    tenantQuery.data,
    modulesQuery.data,
    hydrateFromBackend,
    t,
  ]);

  useEffect(() => {
    if (notificationsQuery.data) {
      hydrateNotifications(notificationsQuery.data);
    }
  }, [notificationsQuery.data, hydrateNotifications]);

  useEffect(() => {
    if (!fatalError) {
      setStoreError(null);
      setShownError(null);
      return;
    }
    setStoreError(fatalError.message);
    if (!hydrated) {
      setShownError(fatalError.message);
      dismissSplash();
    }
  }, [fatalError, hydrated, setStoreError]);

  useEffect(() => {
    if (auth.isLoading) {
      setSplashStatus(t('bootstrap.authenticating'));
      return;
    }
    if (!auth.isAuthenticated) {
      setSplashStatus(t('bootstrap.authenticating'));
      return;
    }
    if (!ready) {
      setSplashStatus(t('bootstrap.profile'));
      return;
    }
    setSplashStatus(t('bootstrap.ready'));
  }, [auth.isLoading, auth.isAuthenticated, ready, t]);

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      dismissSplash();
    }
  }, [auth.isLoading, auth.isAuthenticated]);

  const retry = () => {
    setRetrying(true);
    void Promise.all([profileQuery.refetch(), tenantQuery.refetch(), modulesQuery.refetch()]).finally(() => {
      setRetrying(false);
    });
  };

  if (auth.isLoading) {
    return <BootstrapFrame message={t('bootstrap.authenticating')} />;
  }

  if (!auth.isAuthenticated) {
    return <SignInScreen />;
  }

  if (shownError && !hydrated) {
    return <BootstrapError message={shownError} onRetry={retry} />;
  }

  if (!hydrated) {
    return <BootstrapFrame message={retrying ? t('bootstrap.retry') : t('bootstrap.profile')} />;
  }

  return <>{children}</>;
}
