import type { ReactNode } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { CircleAlert, RefreshCw, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';

function ContentFallback({ error, resetErrorBoundary }: FallbackProps) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-[58vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center shadow-soft">
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlert className="size-5" />
        </span>
        <h2 className="mt-3 text-base font-semibold text-foreground">{t('shell.errorTitle')}</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{t('shell.errorBody')}</p>
        {error instanceof Error ? (
          <code className="mt-3 block max-h-20 overflow-auto rounded-md bg-muted p-2 text-left text-[10px] leading-relaxed text-muted-foreground">
            {error.message}
          </code>
        ) : null}
        <div className="mt-4 flex items-center justify-center gap-2">
          <Button size="sm" variant="outline" onClick={resetErrorBoundary}>
            <RotateCcw />
            {t('shell.resetView')}
          </Button>
          <Button size="sm" onClick={() => window.location.reload()}>
            <RefreshCw />
            {t('shell.retry')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function WidgetFallback() {
  const { t } = useTranslation();
  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3 text-[11px] text-muted-foreground">
      {t('shell.widgetError')}
    </div>
  );
}

function InlineFallback({ error }: FallbackProps) {
  return (
    <div className="p-4 text-xs text-muted-foreground">
      This panel could not render.
      {error instanceof Error ? <span className="ml-1 opacity-70">({error.message})</span> : null}
    </div>
  );
}

export function ContentBoundary({ children, resetKey }: { children: ReactNode; resetKey?: string }) {
  return (
    <ErrorBoundary FallbackComponent={ContentFallback} resetKeys={resetKey ? [resetKey] : []}>
      {children}
    </ErrorBoundary>
  );
}

export function WidgetBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary FallbackComponent={WidgetFallback}>{children}</ErrorBoundary>;
}

export function CommandBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary FallbackComponent={InlineFallback}>{children}</ErrorBoundary>;
}

export function NotificationBoundary({ children }: { children: ReactNode }) {
  return <ErrorBoundary FallbackComponent={InlineFallback}>{children}</ErrorBoundary>;
}
