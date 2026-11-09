import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/core/utils/cn';
import { useAppAbility } from '@/core/utils/ability-context';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { hasFeature, isAllowed } from '@/core/utils/permissions';

export interface AccessGuardProps {
  action?: string;
  subject?: string;
  featureFlag?: string;
  children: ReactNode;
  fallback?: ReactNode;
  mode?: 'block' | 'card';
}

interface AccessDeniedProps {
  action?: string;
  subject?: string;
  featureFlag?: string;
  compact?: boolean;
}

export function AccessDenied({ action, subject, featureFlag, compact = false }: AccessDeniedProps) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/25 px-6 text-center',
        compact ? 'py-8' : 'min-h-[52vh] py-14',
      )}
    >
      <span className="grid size-11 place-items-center rounded-full bg-warning/12 text-warning">
        <ShieldCheck className="size-5" />
      </span>
      <p className="text-sm font-semibold text-foreground">{t('shell.deniedTitle')}</p>
      <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{t('shell.deniedBody')}</p>
      <code className="mt-1 rounded bg-muted px-2 py-1 text-[10px] text-muted-foreground">
        {subject ? action + ' · ' + subject : featureFlag ? 'flag · ' + featureFlag : 'restricted'}
      </code>
    </div>
  );
}

/**
 * Declarative CASL + feature-flag guard used by routes, pages and shell items.
 * Navigation itself is pre-filtered, so this is the defence-in-depth layer.
 */
export function AccessGuard({ action, subject, featureFlag, children, fallback, mode = 'block' }: AccessGuardProps) {
  const ability = useAppAbility();
  const user = useShellConfigStore((state) => state.user);

  const permitted =
    (!action || !subject ? true : isAllowed(ability, { action, subject })) && hasFeature(user, featureFlag);

  if (permitted) return <>{children}</>;

  return (
    <>
      {fallback ?? (
        <AccessDenied action={action} subject={subject} featureFlag={featureFlag} compact={mode === 'card'} />
      )}
    </>
  );
}

export function FeatureFlagGuard({
  flag,
  children,
  fallback,
}: {
  flag: string;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const user = useShellConfigStore((state) => state.user);
  if (hasFeature(user, flag)) return <>{children}</>;
  return <>{fallback ?? <AccessDenied featureFlag={flag} compact />}</>;
}
