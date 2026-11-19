import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, LayoutGrid, Search, Sparkles, X } from 'lucide-react';
import type { ModuleDefinition } from '@/core/api/contracts';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/core/components/ui/card';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/core/components/ui/input-group';
import { EmptyState } from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Separator } from '@/core/components/ui/separator';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { hasRegisteredWidget, ModuleWidgetSlot } from '@/core/registries/module-widget-registry';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { cn } from '@/core/utils/cn';
import { getModuleBadgeCount, getModuleViewCount } from '@/core/utils/nav-model';
import { filterVisibleItems, filterVisibleModules } from '@/core/utils/permissions';

interface ModuleTileEntry {
  module: ModuleDefinition;
  sectionCount: number;
  viewCount: number;
  badgeCount: number;
  searchText: string;
}

interface ModuleGroupEntry {
  id: string;
  label: string;
  items: ModuleTileEntry[];
}

function ModuleTile({
  entry,
  active,
  onSelect,
}: {
  entry: ModuleTileEntry;
  active: boolean;
  onSelect: () => void;
}) {
  const { t } = useTranslation();
  const { module, sectionCount, viewCount, badgeCount } = entry;

  return (
    <Button
      type="button"
      variant="outline"
      onClick={onSelect}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group h-auto w-full min-w-0 flex-col items-stretch justify-between gap-2.5 rounded-xl p-3 text-left whitespace-normal shadow-xs transition-[border-color,background-color,box-shadow,transform]',
        active
          ? 'border-primary/45 bg-primary/[0.06] ring-1 ring-primary/20 hover:bg-primary/[0.09]'
          : 'border-border/80 bg-card hover:border-border hover:bg-accent/50',
      )}
    >
      <div className="flex w-full items-start justify-between gap-2">
        <span
          className={cn(
            'grid size-9 shrink-0 place-items-center rounded-lg transition-colors',
            active
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary',
          )}
        >
          <ModuleIcon name={module.icon} />
        </span>

        <span className="flex shrink-0 items-center gap-1">
          {badgeCount > 0 ? (
            <Badge
              variant="count"
              className="h-5 min-w-5 px-1.5 text-[0.625rem] leading-none"
            >
              {badgeCount > 99 ? '99+' : badgeCount}
            </Badge>
          ) : null}
          {active ? (
            <span className="grid size-5 place-items-center rounded-full bg-primary/15 text-primary [&>svg]:size-3">
              <Check />
            </span>
          ) : null}
        </span>
      </div>

      <div className="w-full min-w-0 space-y-0.5">
        <span className="block truncate text-[0.8125rem] font-semibold leading-snug text-foreground">
          {module.title}
        </span>
        <span className="block truncate text-[0.6875rem] font-normal leading-tight text-muted-foreground">
          {t('shell.moduleMeta', {
            sections: t('shell.sectionCount', { count: sectionCount }),
            views: t('shell.viewCount', { count: viewCount }),
          })}
        </span>
      </div>
    </Button>
  );
}

function ModulesBrowser({
  groups,
  query,
  onQueryChange,
  currentId,
  onSelectModule,
}: {
  groups: ModuleGroupEntry[];
  query: string;
  onQueryChange: (value: string) => void;
  currentId: string | null;
  onSelectModule: (module: ModuleDefinition) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-border/60 px-4 py-2.5">
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={t('shell.searchModules')}
            aria-label={t('shell.searchModules')}
          />
          {query.length > 0 ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label={t('shell.clearSearch')}
                onClick={() => onQueryChange('')}
              >
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      </div>

      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="overscroll-contain [&>div]:!block"
      >
        <div className="space-y-4 px-4 pb-6 pt-3">
          {groups.length === 0 ? (
            <EmptyState
              icon="Search"
              title={t('shell.noModulesFound')}
              body={t('shell.noModulesHint')}
              action={
                <Button variant="outline" size="sm" onClick={() => onQueryChange('')}>
                  {t('shell.clearSearch')}
                </Button>
              }
            />
          ) : (
            groups.map((group, index) => (
              <div key={group.id} className="space-y-2.5">
                {index > 0 ? <Separator /> : null}
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {group.label}
                  </p>
                  <Badge variant="outline" className="px-1.5 py-0 text-[0.625rem]">
                    {group.items.length}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {group.items.map((entry) => (
                    <ModuleTile
                      key={entry.module.id}
                      entry={entry}
                      active={entry.module.id === currentId}
                      onSelect={() => onSelectModule(entry.module)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

/** Mobile bottom sheet hosting searchable modules grid (Primary -> Pinned -> More) and module widget tab. */
export function MobileMoreSheet() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.isMobileMoreOpen);
  const setOpen = useUiStore((state) => state.setMobileMoreOpen);
  const modules = useShellConfigStore((state) => state.modules);
  const tenant = useShellConfigStore((state) => state.tenant);
  const user = useShellConfigStore((state) => state.user);
  const badges = useNotificationStore((state) => state.badges);
  const activeModuleId = useNavigationMemoryStore((state) => state.activeModuleId);
  const ability = useAppAbility();
  const { module } = useActiveWorkspace();
  const { openModule } = useShellNav();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'modules' | 'widget'>('modules');

  const primary = filterVisibleModules(modules?.primary ?? [], ability, user);
  const pinned = filterVisibleModules(modules?.pinned ?? [], ability, user);
  const more = filterVisibleModules(modules?.more ?? [], ability, user);
  const currentId = activeModuleId ?? module?.id ?? null;
  const totalAuthorized = primary.length + pinned.length + more.length;
  const hasWidget = hasRegisteredWidget(module?.widget);
  const resolvedTab = hasWidget && activeTab === 'widget' ? 'widget' : 'modules';

  const groups = useMemo<ModuleGroupEntry[]>(() => {
    const keyword = query.trim().toLowerCase();
    const mapEntry = (entry: ModuleDefinition): ModuleTileEntry => {
      const visible = filterVisibleItems(entry, ability, user);
      const searchText = [
        entry.title,
        entry.code,
        entry.id,
        ...visible.sections.flatMap((section) => [
          section.title ?? '',
          ...section.items.map((item) => item.title),
        ]),
      ]
        .join(' ')
        .toLowerCase();

      return {
        module: entry,
        sectionCount: visible.sections.length,
        viewCount: getModuleViewCount(visible),
        badgeCount: getModuleBadgeCount(visible, badges),
        searchText,
      };
    };

    const rawGroups: Array<{ id: string; label: string; list: ModuleDefinition[] }> = [
      { id: 'primary', label: t('shell.primary'), list: primary },
      { id: 'pinned', label: t('shell.pinned'), list: pinned },
      { id: 'more', label: t('shell.more'), list: more },
    ];

    return rawGroups
      .map((group) => ({
        id: group.id,
        label: group.label,
        items: group.list
          .map(mapEntry)
          .filter((item) => !keyword || item.searchText.includes(keyword)),
      }))
      .filter((group) => group.items.length > 0);
  }, [ability, badges, more, pinned, primary, query, t, user]);

  const filteredCount = useMemo(
    () => groups.reduce((total, group) => total + group.items.length, 0),
    [groups],
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery('');
      setActiveTab('modules');
    }
  };

  const handleSelectModule = (entry: ModuleDefinition) => {
    openModule(entry);
    handleOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[82dvh] max-h-[88dvh] gap-0 overflow-hidden rounded-t-2xl p-0"
      >
        <div
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-border"
          aria-hidden="true"
        />

        <SheetHeader className="shrink-0 border-b border-border/70 px-4 pb-3 pt-2.5 pr-12">
          <div className="flex items-center gap-2">
            <SheetTitle>{t('shell.allModules')}</SheetTitle>
            <Badge variant="secondary" className="normal-case tracking-normal">
              {totalAuthorized}
            </Badge>
          </div>
          <SheetDescription>
            {tenant?.tenant.name ?? 'BuzMag'} ·{' '}
            {t('shell.authorizedModulesCount', { count: totalAuthorized })}
          </SheetDescription>
        </SheetHeader>

        {hasWidget && module?.widget ? (
          <Tabs
            value={resolvedTab}
            onValueChange={(value) => setActiveTab(value === 'widget' ? 'widget' : 'modules')}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="shrink-0 border-b border-border/60 bg-muted/30 px-4 py-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="modules">
                  <LayoutGrid className="size-3.5" />
                  <span>{t('shell.modulesTab')}</span>
                  <Badge variant="secondary" className="ml-0.5 px-1.5 py-0 text-[0.625rem]">
                    {filteredCount}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="widget">
                  <Sparkles className="size-3.5" />
                  <span className="truncate">{t('shell.widgetTab')}</span>
                  <Badge variant="outline" className="ml-0.5 px-1.5 py-0 text-[0.625rem] normal-case">
                    {t('common.live')}
                  </Badge>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="modules"
              className="mt-0 min-h-0 flex-1 flex-col data-[state=active]:flex data-[state=inactive]:hidden"
            >
              <ModulesBrowser
                groups={groups}
                query={query}
                onQueryChange={setQuery}
                currentId={currentId}
                onSelectModule={handleSelectModule}
              />
            </TabsContent>

            <TabsContent
              value="widget"
              className="mt-0 min-h-0 flex-1 flex-col data-[state=active]:flex data-[state=inactive]:hidden"
            >
              <ScrollArea
                className="min-h-0 flex-1"
                viewportClassName="overscroll-contain [&>div]:!block"
              >
                <div className="p-4 pb-6">
                  <Card>
                    <CardHeader className="border-b border-border/70">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                          <ModuleIcon name={module.icon} className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <CardTitle className="truncate">{module.title}</CardTitle>
                          <CardDescription>{t('shell.widgetTab')}</CardDescription>
                        </div>
                      </div>
                      <CardAction>
                        <Badge variant="outline" className="normal-case tracking-normal">
                          {t('common.live')}
                        </Badge>
                      </CardAction>
                    </CardHeader>
                    <CardContent>
                      <ModuleWidgetSlot
                        widget={module.widget}
                        className="mt-0 border-0 bg-transparent p-0"
                      />
                    </CardContent>
                  </Card>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        ) : (
          <ModulesBrowser
            groups={groups}
            query={query}
            onQueryChange={setQuery}
            currentId={currentId}
            onSelectModule={handleSelectModule}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
