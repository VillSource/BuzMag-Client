import { useEffect } from 'react';
import { Moon, MoreHorizontal, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleDefinition } from '@/core/api/contracts';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import { Popover, PopoverContent, PopoverTrigger } from '@/core/components/ui/popover';
import { ShellLogo } from '@/core/components/shell/shell-logo';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { NavContextMenu } from '@/core/components/shell/nav-context-menu';
import { ProfileMenu, UserAvatar } from '@/core/components/shell/profile-menu';
import { useAppAbility } from '@/core/utils/ability-context';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { filterVisibleModules } from '@/core/utils/permissions';
import { cn } from '@/core/utils/cn';

function shortcutLabel(shortcut: string): string {
  return shortcut.replace('alt+', '⌥').replace('mod+', '⌘').replace('ctrl+', 'Ctrl+');
}

function RailItem({
  module,
  active,
  onSelect,
}: {
  module: ModuleDefinition;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <NavContextMenu module={module}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={onSelect}
            aria-current={active ? 'page' : undefined}
            aria-label={module.title}
            className={cn(
              'group relative grid size-10 place-items-center rounded-lg transition-colors',
              active
                ? 'bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-rail-foreground hover:bg-white/8 hover:text-white',
            )}
          >
            {active ? (
              <span className="absolute -left-1.5 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
            ) : null}
            <ModuleIcon name={module.icon} className="size-5" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="right" className="flex items-center gap-2">
          <span>{module.title}</span>
          {module.shortcut ? (
            <kbd className="rounded border border-border bg-muted px-1 py-0.5 text-[9px] text-muted-foreground">
              {shortcutLabel(module.shortcut)}
            </kbd>
          ) : null}
        </TooltipContent>
      </Tooltip>
    </NavContextMenu>
  );
}

function MoreModules({ modules }: { modules: ModuleDefinition[] }) {
  const { t } = useTranslation();
  const { openModule } = useShellNav();

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={t('shell.moreModules')}
              className="grid size-10 place-items-center rounded-lg text-rail-foreground transition-colors hover:bg-white/8 hover:text-white data-[state=open]:bg-white/10 data-[state=open]:text-white"
            >
              <MoreHorizontal className="size-5" />
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="right">{t('shell.moreModules')}</TooltipContent>
      </Tooltip>
      <PopoverContent side="right" align="start" className="w-60 p-1.5">
        <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          {t('shell.moreModules')}
        </p>
        <div className="space-y-0.5">
          {modules.map((module) => (
            <button
              key={module.id}
              type="button"
              onClick={() => openModule(module)}
              className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm text-foreground transition-colors hover:bg-accent"
            >
              <span className="grid size-7 place-items-center rounded-md bg-muted text-muted-foreground">
                <ModuleIcon name={module.icon} className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1 truncate">{module.title}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Zone 2 — VS Code style mini rail (desktop only). */
export function MiniRail() {
  const { t } = useTranslation();
  const user = useShellConfigStore((state) => state.user);
  const modules = useShellConfigStore((state) => state.modules);
  const mode = useShellConfigStore((state) => state.mode);
  const setMode = useShellConfigStore((state) => state.setMode);
  const activeModuleId = useNavigationMemoryStore((state) => state.activeModuleId);
  const { moduleId } = useActiveWorkspace();
  const { openModule } = useShellNav();
  const ability = useAppAbility();

  const primary = filterVisibleModules(modules?.primary ?? [], ability, user);
  const pinned = filterVisibleModules(modules?.pinned ?? [], ability, user);
  const more = filterVisibleModules(modules?.more ?? [], ability, user);
  const currentId = moduleId ?? activeModuleId;

  useEffect(() => {
    if (moduleId && moduleId !== activeModuleId) {
      useNavigationMemoryStore.getState().setActiveModule(moduleId);
    }
  }, [moduleId, activeModuleId]);

  return (
    <aside className="relative hidden w-16 shrink-0 flex-col border-r border-white/8 bg-rail rail-gradient lg:flex">
      <div className="flex h-14 w-16 shrink-0 items-center justify-center border-b border-white/8">
        <ShellLogo />
      </div>

      <ScrollArea className="flex-1 py-2">
        <nav className="flex flex-col items-center gap-1 px-3">
          {primary.map((module) => (
            <RailItem
              key={module.id}
              module={module}
              active={module.id === currentId}
              onSelect={() => openModule(module)}
            />
          ))}

          {pinned.length > 0 ? <div className="my-1.5 h-px w-8 bg-white/10" /> : null}
          {pinned.map((module) => (
            <RailItem
              key={module.id}
              module={module}
              active={module.id === currentId}
              onSelect={() => openModule(module)}
            />
          ))}

          {more.length > 0 ? (
            <>
              <div className="my-1.5 h-px w-8 bg-white/10" />
              <MoreModules modules={more} />
            </>
          ) : null}
        </nav>
      </ScrollArea>

      <div className="flex flex-col items-center gap-1 border-t border-white/8 py-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('shell.theme')}
              onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
              className="text-rail-foreground hover:bg-white/10 hover:text-white"
            >
              {mode === 'dark' ? <Sun /> : <Moon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{t('shell.theme')}</TooltipContent>
        </Tooltip>

        <ProfileMenu side="right" align="end">
          <button
            type="button"
            aria-label={t('shell.profile')}
            className="mt-1 rounded-full outline-none ring-offset-2 ring-offset-rail focus-visible:ring-2 focus-visible:ring-primary"
          >
            <UserAvatar className="size-8" />
          </button>
        </ProfileMenu>
      </div>
    </aside>
  );
}
