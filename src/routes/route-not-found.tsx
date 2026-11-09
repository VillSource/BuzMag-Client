import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/core/components/ui/button';
import { EmptyState } from '@/core/components/ui/page-kit';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { flattenModules } from '@/core/utils/nav-model';

export function RouteNotFound() {
  const { t } = useTranslation();
  const modules = useShellConfigStore((state) => state.modules);
  const { openModule } = useShellNav();
  const fallback = flattenModules(modules)[0];

  return (
    <div className="flex min-h-[70vh] items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-soft">
        <EmptyState
          icon="TriangleAlert"
          title={t('shell.notFoundTitle')}
          body={t('shell.notFoundBody')}
          action={
            fallback ? (
              <Button size="sm" onClick={() => openModule(fallback)}>
                <ArrowLeft />
                {t('shell.backToWorkspace')}
              </Button>
            ) : null
          }
        />
      </div>
    </div>
  );
}
