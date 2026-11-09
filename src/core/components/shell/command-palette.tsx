import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  CheckCheck,
  Command as CommandIcon,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCog,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ColorMode } from '@/core/api/contracts';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/core/components/ui/command';
import { Kbd } from '@/core/components/ui/kbd';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { CommandBoundary } from '@/core/components/guards/error-boundaries';
import { useShellAuth } from '@/app/providers/auth-provider';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useNotificationStore, selectUnreadCount } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleItems, filterVisibleModules } from '@/core/utils/permissions';
import { flattenModules } from '@/core/utils/nav-model';
import { cn } from '@/core/utils/cn';

interface ShellAction {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
}

const DENSITY_CYCLE = { comfortable: 'normal', normal: 'compact', compact: 'comfortable' } as const;

function shortcutGlyphs(shortcut?: string): string {
  if (!shortcut) return '';
  return shortcut.replace('alt+', '⌥').replace('mod+', '⌘').replace('ctrl+', 'Ctrl+');
}

export function CommandPalette() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.isCommandOpen);
  const close = useUiStore((state) => state.closeCommand);
  const setOpen = useUiStore((state) => state.setNotificationsOpen);
  const setShortcutsOpen = useUiStore((state) => state.setShortcutsOpen);
  const { module, menu } = useActiveWorkspace();
  const { openModule, openMenuItem } = useShellNav();
  const auth = useShellAuth();

  const modules = useShellConfigStore((state) => state.modules);
  const user = useShellConfigStore((state) => state.user);
  const tenant = useShellConfigStore((state) => state.tenant);
  const mode = useShellConfigStore((state) => state.mode);
  const density = useShellConfigStore((state) => state.density);
  const demoRole = useShellConfigStore((state) => state.demoRole);
  const setMode = useShellConfigStore((state) => state.setMode);
  const setDensity = useShellConfigStore((state) => state.setDensity);
  const setTenant = useShellConfigStore((state) => state.setTenant);
  const setDemoRole = useShellConfigStore((state) => state.setDemoRole);
  const setImpersonation = useShellConfigStore((state) => state.setImpersonation);
  const recentIds = useNavigationMemoryStore((state) => state.recentModuleIds);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const unread = useNotificationStore(selectUnreadCount);
  const ability = useAppAbility();

  const visibleModules = filterVisibleModules(flattenModules(modules), ability, user);
  const recentModules = recentIds
    .map((id) => visibleModules.find((entry) => entry.id === id))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .slice(0, 3);

  const currentModule = module ? filterVisibleItems(module, ability, user) : null;
  const otherModules = visibleModules
    .filter((entry) => entry.id !== currentModule?.id)
    .map((entry) => filterVisibleItems(entry, ability, user))
    .filter((entry) => entry.sections.length > 0);

  const actions: ShellAction[] = [
    {
      id: 'theme',
      label: mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
      hint: t('shell.theme'),
      icon: mode === 'dark' ? Sun : Moon,
      run: () => setMode((mode === 'dark' ? 'light' : 'dark') as ColorMode),
    },
    {
      id: 'density',
      label: 'Cycle UI density',
      hint: density + ' → ' + DENSITY_CYCLE[density],
      icon: SlidersHorizontal,
      run: () => setDensity(DENSITY_CYCLE[density]),
    },
    {
      id: 'impersonate',
      label: user?.impersonation ? t('shell.stopImpersonation') : t('shell.impersonate'),
      icon: UserCog,
      run: () => setImpersonation(user?.impersonation ? null : 'usr_sarah'),
    },
    {
      id: 'mark-read',
      label: t('shell.markAllRead'),
      hint: unread + ' ' + t('shell.unread'),
      icon: CheckCheck,
      run: () => markAllRead(),
    },
    {
      id: 'notifications',
      label: t('shell.notifications'),
      hint: String(unread),
      icon: CommandIcon,
      run: () => setOpen(true),
    },
    {
      id: 'shortcuts',
      label: t('shell.shortcuts'),
      icon: CommandIcon,
      run: () => setShortcutsOpen(true),
    },
    {
      id: 'reset-memory',
      label: t('shell.resetMemory'),
      hint: module?.title,
      icon: RotateCcw,
      run: () => {
        if (module) useNavigationMemoryStore.getState().resetModuleMemory(module.id);
      },
    },
    {
      id: 'signout',
      label: t('shell.signOut'),
      icon: LogOut,
      run: () => {
        void auth.signoutRedirect();
      },
    },
  ];

  const run = (callback: () => void) => {
    callback();
    close();
  };

  return (
    <CommandBoundary>
      <CommandDialog open={open} onOpenChange={(next) => (next ? undefined : close())} label={t('shell.command')}>
        <CommandInput placeholder={t('shell.searchPlaceholder')} autoFocus />
        <CommandList>
          <CommandEmpty>{t('shell.commandEmpty')}</CommandEmpty>

          {currentModule && currentModule.sections.length > 0 ? (
            <CommandGroup heading={currentModule.title}>
              {currentModule.sections.flatMap((section) =>
                section.items.map((item) => (
                  <CommandItem
                    key={'menu-' + item.id}
                    value={[currentModule.title, section.title, item.title].filter(Boolean).join(' ')}
                    onSelect={() => {
                      run(() => openMenuItem(currentModule, section, item));
                    }}
                  >
                    <ModuleIcon name={item.icon ?? currentModule.icon} />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {section.title ?? currentModule.title}
                    </span>
                    {menu?.id === item.id ? (
                      <span className="size-1.5 rounded-full bg-primary" aria-label={t('shell.current')} />
                    ) : null}
                  </CommandItem>
                )),
              )}
            </CommandGroup>
          ) : null}

          {otherModules.map((entry) => (
            <CommandGroup key={'menus-' + entry.id} heading={entry.title}>
              {entry.sections.flatMap((section) =>
                section.items.map((item) => (
                  <CommandItem
                    key={'menu-' + entry.id + '-' + item.id}
                    value={[entry.title, section.title, item.title].filter(Boolean).join(' ')}
                    onSelect={() => {
                      run(() => openMenuItem(entry, section, item));
                    }}
                  >
                    <ModuleIcon name={item.icon ?? entry.icon} />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {section.title ?? entry.title}
                    </span>
                  </CommandItem>
                )),
              )}
            </CommandGroup>
          ))}

          {recentModules.length > 0 ? (
            <>
              <CommandSeparator />
              <CommandGroup heading={t('shell.recent')}>
                {recentModules.map((entry) => (
                  <CommandItem
                    key={'recent-' + entry.id}
                    value={'recent ' + entry.title}
                    onSelect={() => run(() => openModule(entry))}
                  >
                    <ModuleIcon name={entry.icon} />
                    <span className="flex-1 truncate">{entry.title}</span>
                    <CommandShortcut>{shortcutGlyphs(entry.shortcut)}</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : null}

          <CommandSeparator />
          <CommandGroup heading={t('shell.navigation')}>
            {visibleModules.map((entry) => (
              <CommandItem
                key={'module-' + entry.id}
                value={'go ' + entry.title + ' ' + entry.code}
                onSelect={() => run(() => openModule(entry))}
              >
                <ModuleIcon name={entry.icon} />
                <span className="flex-1 truncate">{entry.title}</span>
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {entry.sections.length} sections
                </span>
                <CommandShortcut>{shortcutGlyphs(entry.shortcut)}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading={t('shell.workspace')}>
            {(tenant?.availableTenants ?? []).map((entry) => (
              <CommandItem
                key={'tenant-' + entry.id}
                value={'workspace ' + entry.name}
                onSelect={() =>
                  run(() => {
                    setTenant(entry.id);
                  })
                }
              >
                <Building2 />
                <span className="flex-1 truncate">{entry.name}</span>
                {tenant?.tenant.id === entry.id ? (
                  <span className="size-1.5 rounded-full bg-primary" />
                ) : (
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{entry.plan}</span>
                )}
              </CommandItem>
            ))}
            {(['admin', 'controller', 'viewer'] as const).map((role) => (
              <CommandItem
                key={'role-' + role}
                value={'role access ' + role}
                onSelect={() => run(() => setDemoRole(role))}
              >
                <ShieldCheck />
                <span className="flex-1 truncate">
                  {t(role === 'admin' ? 'shell.roleAdmin' : role === 'controller' ? 'shell.roleController' : 'shell.roleViewer')}
                </span>
                {demoRole === role ? (
                  <span className="text-[10px] uppercase tracking-wide text-primary">active</span>
                ) : null}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />
          <CommandGroup heading={t('shell.actions')}>
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <CommandItem
                  key={'action-' + action.id}
                  value={'action ' + action.label + ' ' + (action.hint ?? '')}
                  onSelect={() => run(action.run)}
                >
                  <Icon />
                  <span className="flex-1 truncate">{action.label}</span>
                  {action.hint ? (
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{action.hint}</span>
                  ) : null}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>

        <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/30 px-3 py-2 text-[10px] text-muted-foreground">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-medium text-foreground">{tenant?.tenant.name ?? 'BuzMag'}</span>
            <span className="text-muted-foreground/60">·</span>
            <span>{t('shell.role')}</span>
            <span className="truncate text-foreground">{demoRole}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="hidden items-center gap-1 sm:flex">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> {t('shell.commandFooterNavigate')}
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↵</Kbd> {t('shell.commandFooterSelect')}
            </span>
            <span className={cn('flex items-center gap-1')}>
              <Kbd>esc</Kbd> {t('shell.commandFooterClose')}
            </span>
          </div>
        </div>
      </CommandDialog>
    </CommandBoundary>
  );
}
