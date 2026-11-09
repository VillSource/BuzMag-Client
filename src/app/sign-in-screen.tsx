import { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/core/components/ui/button';
import { ShellLogo } from '@/core/components/shell/shell-logo';
import { useShellAuth } from '@/app/providers/auth-provider';
import { RUNTIME_CONFIG } from '@/core/utils/env';

export function SignInScreen() {
  const { t } = useTranslation();
  const auth = useShellAuth();
  const [pending, setPending] = useState(false);

  const signIn = async () => {
    setPending(true);
    try {
      await auth.signinRedirect();
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid min-h-dvh grid-cols-1 overflow-hidden bg-background lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#070b13] p-10 text-slate-100 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(900px 500px at 10% 0%, rgba(99,102,241,0.32), transparent 60%), radial-gradient(700px 500px at 90% 100%, rgba(14,165,233,0.22), transparent 60%)',
          }}
        />
        <div className="relative flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-[linear-gradient(145deg,#6366f1,#0ea5e9)] text-base font-extrabold text-white shadow-lg">
            B
          </span>
          <span className="text-lg font-semibold tracking-tight">
            Buz<span className="text-indigo-300">Mag</span>
          </span>
        </div>

        <div className="relative max-w-md space-y-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-indigo-300">
            Modular ERP workspace
          </p>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Every operating system of your business, in one calm workspace.
          </h1>
          <p className="text-sm leading-relaxed text-slate-400">
            Data-driven modules, deep-linkable views and tenant-aware permissions — engineered for
            finance, inventory, sales and people teams that move fast.
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-300">
            {[t('auth.feature1'), t('auth.feature2'), t('auth.feature3')].map((feature) => (
              <li key={feature} className="flex items-center gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <ShieldCheck className="size-3.5" />
          OIDC PKCE · tenant-scoped cache · clean URLs
        </div>
      </aside>

      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <ShellLogo wordmark />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t('auth.title')}</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t('auth.subtitle')}</p>

          <Button className="mt-7 h-10 w-full" onClick={() => void signIn()} disabled={pending}>
            {pending ? t('auth.signingIn') : t('auth.signIn')}
            <ArrowRight className="size-4" />
          </Button>

          {RUNTIME_CONFIG.authMode === 'mock' ? (
            <p className="mt-3 text-center text-[11px] text-muted-foreground">{t('auth.mock')}</p>
          ) : null}

          <div className="mt-6 rounded-lg border border-border/70 bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">
            Your workspace is resolved from <span className="font-medium text-foreground">/api/user/profile</span>,{' '}
            <span className="font-medium text-foreground">/api/tenant/config</span> and{' '}
            <span className="font-medium text-foreground">/api/system/modules</span> after authentication.
          </div>

          <p className="mt-8 text-[10px] uppercase tracking-[0.16em] text-muted-foreground/70">
            BuzMag · v0.1 · {new Date().getFullYear()}
          </p>
        </div>
      </section>
    </div>
  );
}
