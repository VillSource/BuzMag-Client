import { LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleDefinition } from '@/core/api/contracts';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleModules } from '@/core/utils/permissions';
import { cn } from '@/core/utils/cn';

function DockButton({
  module,
  active,
  onSelect,
}: {
  module: ModuleDefinition;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? 'page' : undefined}
      aria-label={module.title}
      title={module.title}
      className={cn(
        'relative flex w-[52px] flex-col items-center gap-1 rounded-full py-1.5 transition-colors',
        active
          ? 'bg-primary/12 text-primary'
          : 'text-muted-foreground hover:bg-background/70 hover:text-foreground',
      )}
    >
      <ModuleIcon name={module.icon} className="size-[1.15rem]" />
      <span className="max-w-full truncate px-0 text-[8px] font-medium leading-none">{module.title}</span>
      {active ? <span className="absolute bottom-0.5 size-1 rounded-full bg-primary" /> : null}
    </button>
  );
}

/** Zone 2 (mobile) — Material Design 3 tonal floating dock: 4 primary + latest + drawer. */
export function MobileFloatingDock() {
  const { t } = useTranslation();
  const modules = useShellConfigStore((state) => state.modules);
  const user = useShellConfigStore((state) => state.user);
  const ability = useAppAbility();
  const activeModuleId = useNavigationMemoryStore((state) => state.activeModuleId);
  const latestModuleId = useNavigationMemoryStore((state) => state.latestMobileModuleId);
  const setMobileMoreOpen = useUiStore((state) => state.setMobileMoreOpen);
  const { moduleId } = useActiveWorkspace();
  const { openModule } = useShellNav();

  const primary = filterVisibleModules(modules?.primary ?? [], ability, user);
  const pinned = filterVisibleModules(modules?.pinned ?? [], ability, user);
  const more = filterVisibleModules(modules?.more ?? [], ability, user);

  const latest =
    [...pinned, ...more].find((module) => module.id === latestModuleId) ?? pinned[0] ?? more[0] ?? null;

  const items = (latest ? [...primary.slice(0, 4), latest] : primary.slice(0, 4)).filter(
    (module, index, list) => list.findIndex((entry) => entry.id === module.id) === index,
  );

  const currentId = moduleId ?? activeModuleId;

  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 lg:hidden">
      <div
        className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-border/70 bg-secondary/95 p-1.5 shadow-dock backdrop-blur"
        style={{ marginBottom: 'max(0px, env(safe-area-inset-bottom))' }}
        role="navigation"
        aria-label={t('shell.primary')}
      >
        {items.map((module) => (
          <DockButton
            key={module.id}
            module={module}
            active={module.id === currentId}
            onSelect={() => openModule(module)}
          />
        ))}
        <span className="mx-1 h-8 w-px bg-border" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          aria-label={t('shell.allModules')}
          title={t('shell.allModules')}
          className="flex w-[48px] flex-col items-center gap-1 rounded-full py-1.5 text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground"
        >
          <LayoutGrid className="size-[1.15rem]" />
          <span className="text-[8.5px] font-medium leading-none">{t('shell.all')}</span>
        </button>
      </div>
    </div>
  );
}
