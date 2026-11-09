import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import type { ModuleDefinition } from '@/core/api/contracts';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { ModuleWidgetSlot } from '@/core/registries/module-widget-registry';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { filterVisibleModules } from '@/core/utils/permissions';

function ModuleRow({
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
      className={
        'flex w-full items-center gap-3 rounded-lg border px-2.5 py-2 text-left transition-colors ' +
        (active ? 'border-primary/25 bg-primary/8' : 'border-transparent hover:bg-muted/60')
      }
    >
      <span
        className={
          'grid size-9 shrink-0 place-items-center rounded-lg ' +
          (active ? 'bg-primary/12 text-primary' : 'bg-muted text-muted-foreground')
        }
      >
        <ModuleIcon name={module.icon} className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium text-foreground">{module.title}</span>
        <span className="block text-[10px] text-muted-foreground">{module.sections.length} sections</span>
      </span>
      {active ? <Check className="size-4 text-primary" /> : null}
    </button>
  );
}

/** Mobile drawer that hosts pinned/more modules plus the module widget. */
export function MobileMoreSheet() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.isMobileMoreOpen);
  const setOpen = useUiStore((state) => state.setMobileMoreOpen);
  const modules = useShellConfigStore((state) => state.modules);
  const tenant = useShellConfigStore((state) => state.tenant);
  const user = useShellConfigStore((state) => state.user);
  const activeModuleId = useNavigationMemoryStore((state) => state.activeModuleId);
  const ability = useAppAbility();
  const { module } = useActiveWorkspace();
  const { openModule } = useShellNav();

  const primary = filterVisibleModules(modules?.primary ?? [], ability, user);
  const pinned = filterVisibleModules(modules?.pinned ?? [], ability, user);
  const more = filterVisibleModules(modules?.more ?? [], ability, user);
  const currentId = activeModuleId ?? module?.id ?? null;

  const groups: Array<{ label: string; items: ModuleDefinition[] }> = [
    { label: t('shell.pinned'), items: pinned },
    { label: t('shell.more'), items: more },
    { label: t('shell.primary'), items: primary },
  ].filter((group) => group.items.length > 0);

  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="max-h-[88dvh] gap-0 rounded-t-2xl p-0" showCloseButton={false}>
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />
        <SheetHeader className="border-b-0 pb-2 pt-3">
          <div className="flex items-center justify-between gap-2">
            <SheetTitle>{t('shell.allModules')}</SheetTitle>
            <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={close}>
              {t('common.close')}
            </Button>
          </div>
          <SheetDescription>
            {tenant?.tenant.name ?? 'BuzMag'} · {primary.length + pinned.length + more.length} authorized modules
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <div className="px-3 pb-6">
            {module?.widget ? (
              <div className="mb-3 overflow-hidden rounded-xl border border-border/70">
                <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3 py-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {module.title} widget
                  </span>
                  <Badge variant="outline" className="normal-case tracking-normal">
                    live
                  </Badge>
                </div>
                <div className="p-2.5">
                  <ModuleWidgetSlot widget={module.widget} />
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              {groups.map((group) => (
                <div key={group.label}>
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((entry) => (
                      <ModuleRow
                        key={entry.id}
                        module={entry}
                        active={entry.id === currentId}
                        onSelect={() => {
                          openModule(entry);
                          close();
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
