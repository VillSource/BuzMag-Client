import type { ReactNode } from 'react';
import { Copy, ExternalLink, Pin, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type {
  MenuItemDefinition,
  MenuSectionDefinition,
  ModuleDefinition,
} from '@/core/api/contracts';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '@/core/components/ui/context-menu';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { buildWorkspaceHref, parseMenuPath } from '@/core/utils/nav-model';

interface NavContextMenuProps {
  module: ModuleDefinition;
  item?: MenuItemDefinition | null;
  section?: MenuSectionDefinition | null;
  children: ReactNode;
}

/** Right-click affordances shared by the rail, sidebar and content surface. */
export function NavContextMenu({ module, item, section, children }: NavContextMenuProps) {
  const { t } = useTranslation();
  const { openModule, openMenuItem, resetModuleMemory } = useShellNav();

  const parsedItem = item ? parseMenuPath(item.path) : null;
  const href = item
    ? buildWorkspaceHref(module.id, item.id, { ...(parsedItem?.search ?? {}), section: section?.id })
    : module.defaultPath;
  const absolute = typeof window === 'undefined' ? href : window.location.origin + href;

  const open = () => {
    if (item && section) openMenuItem(module, section, item);
    else openModule(module);
  };

  const copy = () => {
    void navigator.clipboard
      .writeText(absolute)
      .then(() => toast.success(t('shell.copied'), { description: absolute }))
      .catch(() => toast.error('Clipboard unavailable'));
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuLabel>{item?.title ?? module.title}</ContextMenuLabel>
        <ContextMenuItem onSelect={open}>
          <ExternalLink />
          {t('shell.openView')}
          <ContextMenuShortcut>↵</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          onSelect={() => {
            window.open(absolute, '_blank', 'noopener,noreferrer');
          }}
        >
          <ExternalLink />
          {t('shell.openNewTab')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={copy}>
          <Copy />
          {t('shell.copyDeepLink')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          onSelect={() => {
            resetModuleMemory(module.id);
            toast.success(t('shell.memoryReset'), { description: module.title });
          }}
        >
          <RotateCcw />
          {t('shell.resetMemory')}
        </ContextMenuItem>
        <ContextMenuItem
          onSelect={() => {
            toast.info(t('shell.pinToRail'), { description: t('shell.pinnedToast') });
          }}
        >
          <Pin />
          {t('shell.pinToRail')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
