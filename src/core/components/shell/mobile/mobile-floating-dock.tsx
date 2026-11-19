import { LayoutGrid } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ModuleDefinition } from '@/core/api/contracts';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Separator } from '@/core/components/ui/separator';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { cn } from '@/core/utils/cn';
import { getModuleBadgeCount, resolveMobileDockItems } from '@/core/utils/nav-model';
import { filterVisibleItems, filterVisibleModules } from '@/core/utils/permissions';

interface DockItemButtonProps {
  label: string;
  active: boolean;
  badgeCount?: number;
  onSelect: () => void;
  ariaExpanded?: boolean;
  icon: React.ReactNode;
}

function DockItemButton({
  label,
  active,
  badgeCount = 0,
  onSelect,
  ariaExpanded,
  icon,
}: DockItemButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onSelect}
      aria-current={active && ariaExpanded === undefined ? 'page' : undefined}
      aria-expanded={ariaExpanded}
      aria-label={label}
      title={label}
      className={cn(
        'relative flex h-auto min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-center transition-colors [&_svg]:size-[1.125rem]',
        active
          ? 'bg-primary/12 text-primary hover:bg-primary/16 hover:text-primary'
          : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
      )}
    >
      <span className="relative inline-flex items-center justify-center">
        {icon}
        {badgeCount > 0 ? (
          <Badge
            variant="count"
            className="absolute -right-3 -top-1.5 h-4 min-w-4 px-1 text-[0.5625rem] leading-none shadow-xs"
          >
            {badgeCount > 99 ? '99+' : badgeCount}
          </Badge>
        ) : null}
      </span>
      <span
        className={cn(
          'block max-w-full truncate text-[0.6875rem] leading-tight',
          active ? 'font-semibold' : 'font-medium',
        )}
      >
        {label}
      </span>
    </Button>
  );
}

/** Zone 2 (mobile) — refined 5-slot shadcn floating dock (3 primary + 1 recent/overflow + All). */
export function MobileFloatingDock() {
  const { t } = useTranslation();
  const modules = useShellConfigStore((state) => state.modules);
  const user = useShellConfigStore((state) => state.user);
  const badges = useNotificationStore((state) => state.badges);
  const ability = useAppAbility();
  const activeModuleId = useNavigationMemoryStore((state) => state.activeModuleId);
  const latestModuleId = useNavigationMemoryStore((state) => state.latestMobileModuleId);
  const isMobileMoreOpen = useUiStore((state) => state.isMobileMoreOpen);
  const setMobileMoreOpen = useUiStore((state) => state.setMobileMoreOpen);
  const { moduleId } = useActiveWorkspace();
  const { openModule } = useShellNav();

  const primary = filterVisibleModules(modules?.primary ?? [], ability, user);
  const pinned = filterVisibleModules(modules?.pinned ?? [], ability, user);
  const more = filterVisibleModules(modules?.more ?? [], ability, user);
  const currentId = moduleId ?? activeModuleId;

  const { items, hasActiveOutsideDock } = resolveMobileDockItems({
    primary,
    pinned,
    more,
    latestModuleId,
    currentId,
  });

  if (items.length === 0) return null;

  const getBadgeForModule = (entry: ModuleDefinition) =>
    getModuleBadgeCount(filterVisibleItems(entry, ability, user), badges);

  return (
    <div
      className="pointer-events-none fixed inset-x-3 bottom-3 z-40 mx-auto max-w-md lg:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <nav
        className="pointer-events-auto flex items-stretch gap-1 rounded-2xl border border-border/80 bg-card/90 p-1.5 shadow-float backdrop-blur-md"
        aria-label={t('shell.primary')}
      >
        {items.map((entry) => (
          <DockItemButton
            key={entry.id}
            label={entry.title}
            active={!isMobileMoreOpen && entry.id === currentId}
            badgeCount={getBadgeForModule(entry)}
            onSelect={() => openModule(entry)}
            icon={<ModuleIcon name={entry.icon} />}
          />
        ))}

        <Separator orientation="vertical" className="my-1.5 h-auto self-stretch bg-border/80" />

        <DockItemButton
          label={t('shell.all')}
          active={isMobileMoreOpen || hasActiveOutsideDock}
          ariaExpanded={isMobileMoreOpen}
          onSelect={() => setMobileMoreOpen(true)}
          icon={<LayoutGrid />}
        />
      </nav>
    </div>
  );
}
