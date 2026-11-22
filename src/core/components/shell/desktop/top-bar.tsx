import { Bell, ChevronRight, Moon, PanelLeftOpen, Search, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Kbd } from '@/core/components/ui/kbd';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useNotificationStore, selectUnreadCount } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';

/** Zone 4 — desktop top bar: 2-level breadcrumb, command search, notification bell. */
export function DesktopTopBar() {
  const { t } = useTranslation();
  const { module, menu } = useActiveWorkspace();
  const { openModule } = useShellNav();
  const openCommand = useUiStore((state) => state.openCommand);
  const setNotificationsOpen = useUiStore((state) => state.setNotificationsOpen);
  const isSidebarCollapsed = useNavigationMemoryStore((state) => state.isSidebarCollapsed);
  const toggleSidebar = useNavigationMemoryStore((state) => state.toggleSidebar);
  const mode = useShellConfigStore((state) => state.mode);
  const setMode = useShellConfigStore((state) => state.setMode);
  const unread = useNotificationStore(selectUnreadCount);

  return (
    <header className="hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-card/85 px-3 backdrop-blur lg:flex">
      <div className="flex min-w-0 items-center gap-1.5">
        {isSidebarCollapsed && !module?.hideSecondaryNav ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={toggleSidebar} aria-label={t('shell.expand')}>
                <PanelLeftOpen />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('shell.expand')} · ⌘B</TooltipContent>
          </Tooltip>
        ) : null}

        {module ? (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
            <button
              type="button"
              onClick={() => openModule(module)}
              className="flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ModuleIcon name={module.icon} className="size-4" />
              <span className="truncate font-medium">{module.title}</span>
            </button>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" />
            <span className="truncate rounded-md px-1.5 py-1 text-foreground">{menu?.title ?? '—'}</span>
          </nav>
        ) : (
          <span className="text-sm font-semibold text-foreground">BuzMag</span>
        )}
      </div>

      <div className="flex flex-1 justify-center px-2">
        <button
          type="button"
          onClick={openCommand}
          className="group flex h-8 w-full max-w-xl items-center gap-2 rounded-lg border border-border/80 bg-muted/50 px-2.5 text-left text-xs text-muted-foreground shadow-xs transition-colors hover:border-border hover:bg-muted"
        >
          <Search className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{t('shell.searchPlaceholder')}</span>
          <Kbd className="bg-card">⌘</Kbd>
          <Kbd className="bg-card">K</Kbd>
        </button>
      </div>

      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('shell.theme')}
              onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
            >
              {mode === 'dark' ? <Sun /> : <Moon />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('shell.theme')}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t('shell.notifications')}
              onClick={() => setNotificationsOpen(true)}
              className="relative"
            >
              <Bell />
              {unread > 0 ? (
                <Badge
                  variant="count"
                  className="absolute -right-1 -top-1 h-4 min-w-4 px-1 text-[9px] leading-none"
                >
                  {unread > 9 ? '9+' : unread}
                </Badge>
              ) : null}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{t('shell.notifications')}</TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
