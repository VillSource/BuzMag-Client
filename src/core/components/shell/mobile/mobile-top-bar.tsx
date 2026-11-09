import { Bell, Check, ChevronDown, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { ShellLogo } from '@/core/components/shell/shell-logo';
import { ProfileMenu, UserAvatar } from '@/core/components/shell/profile-menu';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNotificationStore, selectUnreadCount } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleItems } from '@/core/utils/permissions';
import { cn } from '@/core/utils/cn';

/** Zone 4 (mobile) — 2-line section selector, search, notifications, logo, avatar. */
export function MobileTopBar() {
  const { t } = useTranslation();
  const { module, menu, section, menuId } = useActiveWorkspace();
  const { openMenuItem } = useShellNav();
  const openCommand = useUiStore((state) => state.openCommand);
  const setNotificationsOpen = useUiStore((state) => state.setNotificationsOpen);
  const unread = useNotificationStore(selectUnreadCount);
  const user = useShellConfigStore((state) => state.user);
  const ability = useAppAbility();

  const visible = module ? filterVisibleItems(module, ability, user) : null;
  const title = section?.title ?? menu?.title ?? module?.title ?? 'BuzMag';

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-border bg-card/90 px-2.5 backdrop-blur lg:hidden">
      <div className="flex items-center min-w-0 gap-2">
      <ShellLogo compact className="mx-1" />
      {module && visible ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-1 items-center gap-4 rounded-lg px-1 py-1 text-left transition-colors hover:bg-muted"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold leading-tight text-foreground">{title}</span>
                <span className="mt-0.5 flex items-center gap-1 text-[10px] leading-tight text-muted-foreground">
                  <ModuleIcon name={module.icon} className="size-3" />
                  <span className="truncate">{module.title}</span>
                </span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-[70dvh] w-72 overflow-y-auto">
            {visible.sections.map((entry) => (
              <div key={entry.id}>
                <DropdownMenuLabel>{entry.title ?? module.title}</DropdownMenuLabel>
                {entry.items.map((item) => {
                  const active = item.id === menuId;
                  return (
                    <DropdownMenuItem
                      key={item.id}
                      onSelect={() => openMenuItem(module, entry, item)}
                      className={cn(active && 'bg-accent font-medium text-accent-foreground')}
                    >
                      <ModuleIcon name={item.icon ?? module.icon} />
                      <span className="flex-1 truncate">{item.title}</span>
                      {active ? <Check className="ml-auto size-3.5 !text-primary" /> : null}
                    </DropdownMenuItem>
                  );
                })}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">BuzMag</span>
      )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <Button variant="ghost" size="icon-sm" aria-label={t('shell.searchMobile')} onClick={openCommand}>
          <Search />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t('shell.notifications')}
          onClick={() => setNotificationsOpen(true)}
          className="relative"
        >
          <Bell />
          {unread > 0 ? (
            <Badge variant="count" className="absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 text-[9px] leading-none">
              {unread > 9 ? '9+' : unread}
            </Badge>
          ) : null}
        </Button>
        <ProfileMenu side="bottom" align="end">
          <button type="button" aria-label={t('shell.profile')} className="rounded-full">
            <UserAvatar className="size-7" />
          </button>
        </ProfileMenu>
      </div>
    </header>
  );
}
