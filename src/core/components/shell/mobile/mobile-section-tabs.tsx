import { useTranslation } from 'react-i18next';
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleItems } from '@/core/utils/permissions';

/** Zone 3 (mobile) — horizontally scrollable tabs for the active section. */
export function MobileSectionTabs() {
  const { t } = useTranslation();
  const { module, section, menuId } = useActiveWorkspace();
  const { openMenuItem } = useShellNav();
  const badges = useNotificationStore((state) => state.badges);
  const user = useShellConfigStore((state) => state.user);
  const ability = useAppAbility();

  if (!module || !section || module.hideSecondaryNav) return null;

  const filtered = filterVisibleItems(module, ability, user);
  const activeSection = filtered.sections.find((entry) => entry.id === section.id) ?? section;
  if (activeSection.items.length === 0) return null;

  return (
    <div className="shrink-0 border-b border-border bg-card/85 px-2 py-1.5 backdrop-blur lg:hidden">
      <Tabs
        value={menuId ?? activeSection.items[0]?.id ?? ''}
        onValueChange={(value) => {
          const item = activeSection.items.find((entry) => entry.id === value);
          if (item) openMenuItem(module, activeSection, item);
        }}
      >
        <TabsList
          aria-label={t('shell.navigation')}
          className="no-scrollbar flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0"
        >
          {activeSection.items.map((item) => {
            const badge = item.badgeKey ? badges[item.badgeKey] ?? 0 : 0;
            return (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className={
                  'shrink-0 rounded-full border border-transparent bg-muted/60 px-3 py-1.5 text-[11px] font-medium text-muted-foreground ' +
                  'data-[state=active]:border-primary/20 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none'
                }
              >
                {item.title}
                {badge > 0 ? (
                  <span className="ml-1 rounded-full bg-destructive px-1 text-[9px] font-semibold leading-4 text-destructive-foreground">
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    </div>
  );
}
