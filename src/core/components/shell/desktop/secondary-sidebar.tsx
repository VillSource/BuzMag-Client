import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, PanelLeftClose } from 'lucide-react';
import type { MenuSectionDefinition } from '@/core/api/contracts';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Kbd } from '@/core/components/ui/kbd';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { NavContextMenu } from '@/core/components/shell/nav-context-menu';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { ModuleWidgetSlot } from '@/core/registries/module-widget-registry';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleItems } from '@/core/utils/permissions';
import { cn } from '@/core/utils/cn';

interface SectionBlockProps {
  moduleId: string;
  section: MenuSectionDefinition;
  activeMenuId: string | null;
  open: boolean;
  onToggle: () => void;
  badges: Record<string, number>;
}

function SectionBlock({ moduleId, section, activeMenuId, open, onToggle, badges }: SectionBlockProps) {
  const { openMenuItem } = useShellNav();
  const module = useShellConfigStore((state) => state.modules);
  const liveModule =
    module?.primary.find((entry) => entry.id === moduleId) ??
    module?.pinned.find((entry) => entry.id === moduleId) ??
    module?.more.find((entry) => entry.id === moduleId) ??
    null;

  if (!liveModule) return null;

  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground transition-colors hover:text-foreground"
      >
        <span className="truncate">{section.title ?? 'Views'}</span>
        <ChevronDown className={cn('ml-auto size-3 shrink-0 transition-transform', !open && '-rotate-90')} />
      </button>

      {open ? (
        <div className="mt-0.5 space-y-0.5">
          {section.items.map((item) => {
            const active = item.id === activeMenuId;
            const badge = item.badgeKey ? badges[item.badgeKey] ?? 0 : 0;
            return (
              <NavContextMenu key={item.id} module={liveModule} item={item} section={section}>
                <button
                  type="button"
                  onClick={() => openMenuItem(liveModule, section, item)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'group relative flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors',
                    active
                      ? 'bg-primary/10 font-medium text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {active ? (
                    <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r-full bg-primary" />
                  ) : null}
                  <ModuleIcon
                    name={item.icon ?? liveModule.icon}
                    className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground/75')}
                  />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  {badge > 0 ? (
                    <Badge variant="count" className="h-4 min-w-4 px-1 text-[9px] leading-none">
                      {badge > 9 ? '9+' : badge}
                    </Badge>
                  ) : null}
                </button>
              </NavContextMenu>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** Zone 3 — YouTube-style sectioned secondary navigation (desktop only). */
export function SecondarySidebar() {
  const { t } = useTranslation();
  const collapsed = useNavigationMemoryStore((state) => state.isSidebarCollapsed);
  const toggleSidebar = useNavigationMemoryStore((state) => state.toggleSidebar);
  const user = useShellConfigStore((state) => state.user);
  const badges = useNotificationStore((state) => state.badges);
  const ability = useAppAbility();
  const { module, menuId } = useActiveWorkspace();
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  if (!module || module.hideSecondaryNav) return null;

  const visible = filterVisibleItems(module, ability, user);
  const itemCount = visible.sections.reduce((total, section) => total + section.items.length, 0);

  if (collapsed) return null;

  return (
    <aside className="hidden h-full w-60 shrink-0 flex-col overflow-hidden border-r border-border bg-sidebar transition-[width] duration-200 lg:flex">
      <div className="flex h-12 shrink-0 items-center gap-2 px-2.5 pt-1.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
          <ModuleIcon name={module.icon} className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold leading-tight text-foreground">{module.title}</span>
          <span className="block text-[10px] leading-tight text-muted-foreground">
            {visible.sections.length} sections · {itemCount} views
          </span>
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleSidebar}
          aria-label={t('shell.collapse')}
          className="text-muted-foreground"
        >
          <PanelLeftClose />
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-3 px-2 pb-3 pt-1">
          {visible.sections.map((section) => {
            const open = !collapsedSections[section.id];
            return (
              <SectionBlock
                key={section.id}
                moduleId={module.id}
                section={section}
                activeMenuId={menuId}
                open={open}
                onToggle={() =>
                  setCollapsedSections((current) => ({ ...current, [section.id]: !current[section.id] }))
                }
                badges={badges}
              />
            );
          })}

          {visible.sections.length === 0 ? (
            <p className="px-2 py-6 text-center text-[11px] text-muted-foreground">
              No views are available for your role.
            </p>
          ) : null}
        </div>
      </ScrollArea>

      <ModuleWidgetSlot widget={module.widget} />

      <div className="shrink-0 border-t border-border/70 p-2">
        <button
          type="button"
          onClick={toggleSidebar}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <PanelLeftClose className="size-3.5" />
          <span className="flex-1 text-left">{t('shell.collapse')}</span>
          <Kbd>⌘B</Kbd>
        </button>
      </div>
    </aside>
  );
}
