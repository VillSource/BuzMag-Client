import { useTranslation } from 'react-i18next';
import { Command, PanelLeftClose, Search, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/core/components/ui/dialog';
import { Kbd } from '@/core/components/ui/kbd';
import { useUiStore } from '@/core/store/use-ui-store';

const SHORTCUTS = [
  { keys: ['⌘', 'K'], label: 'Open command palette', icon: Command },
  { keys: ['⌘', 'B'], label: 'Toggle secondary sidebar', icon: PanelLeftClose },
  { keys: ['⌥', '1-9'], label: 'Jump to a primary module', icon: Sparkles },
  { keys: ['?'], label: 'Show this shortcut sheet', icon: Search },
];

export function ShortcutsDialog() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.isShortcutsOpen);
  const setOpen = useUiStore((state) => state.setShortcutsOpen);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('shell.shortcuts')}</DialogTitle>
          <DialogDescription>
            Accelerators respect form focus — they never hijack typing inside inputs.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-1.5">
          {SHORTCUTS.map((shortcut) => {
            const Icon = shortcut.icon;
            return (
              <li
                key={shortcut.label}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/25 px-3 py-2"
              >
                <span className="flex items-center gap-2 text-xs text-foreground">
                  <Icon className="size-3.5 text-muted-foreground" />
                  {shortcut.label}
                </span>
                <span className="flex items-center gap-1">
                  {shortcut.keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
