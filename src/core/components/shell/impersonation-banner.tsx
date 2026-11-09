import { useTranslation } from 'react-i18next';
import { UserCog, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/core/components/ui/button';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';

/** Zone 0 — high-contrast banner shown whenever a delegated identity is active. */
export function ImpersonationBanner() {
  const { t } = useTranslation();
  const user = useShellConfigStore((state) => state.user);
  const setImpersonation = useShellConfigStore((state) => state.setImpersonation);
  const impersonation = user?.impersonation;

  if (!impersonation) return null;

  return (
    <div
      role="status"
      className="relative z-50 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-amber-500/35 bg-[linear-gradient(90deg,#78350f_0%,#a16207_55%,#b45309_100%)] px-3 py-1.5 text-amber-50 sm:px-4"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest">
        <UserCog className="size-3.5" />
        {t('shell.impersonationActive')}
      </span>
      <p className="min-w-0 flex-1 truncate text-xs">
        {t('shell.impersonationBody', {
          name: impersonation.userName,
          tenant: impersonation.tenantName,
        })}
      </p>
      <span className="hidden text-[10px] text-amber-100/70 md:inline">{impersonation.reason}</span>
      <Button
        size="sm"
        variant="secondary"
        className="h-7 gap-1 border border-amber-100/30 bg-amber-50/15 px-2 text-[11px] text-amber-50 hover:bg-amber-50/25"
        onClick={() => {
          setImpersonation(null);
          toast.success(t('shell.stopImpersonation'));
        }}
      >
        <X className="size-3.5" />
        {t('shell.stopImpersonation')}
      </Button>
    </div>
  );
}
