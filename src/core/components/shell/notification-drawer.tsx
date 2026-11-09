import { useTranslation } from 'react-i18next';
import {
  CheckCheck,
  CircleCheck,
  Inbox,
  Package,
  Receipt,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { NotificationItem } from '@/core/api/contracts';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { EmptyState } from '@/core/components/ui/page-kit';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/core/components/ui/sheet';
import { NotificationBoundary } from '@/core/components/guards/error-boundaries';
import { useNotificationStore, selectUnreadCount } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { formatRelativeTime } from '@/core/utils/format';
import { cn } from '@/core/utils/cn';

const KIND_ICON = {
  billing: Receipt,
  inventory: Package,
  people: Users,
  system: ShieldCheck,
  approval: CircleCheck,
} as const;

function NotificationRow({ item }: { item: NotificationItem }) {
  const language = useShellConfigStore((state) => state.language);
  const markRead = useNotificationStore((state) => state.markRead);
  const setOpen = useUiStore((state) => state.setNotificationsOpen);
  const { goToHref } = useShellNav();
  const Icon = KIND_ICON[item.kind] ?? ShieldCheck;

  return (
    <button
      type="button"
      onClick={() => {
        markRead(item.id);
        if (item.href) {
          setOpen(false);
          goToHref(item.href, { replace: false });
        }
      }}
      className={cn(
        'group flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors last:border-0 hover:bg-muted/40',
        !item.read && 'bg-primary/[0.035]',
      )}
    >
      <span
        className={cn(
          'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg',
          item.kind === 'approval' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground',
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={cn('text-xs leading-snug text-foreground', !item.read && 'font-semibold')}>
            {item.title}
          </span>
          {!item.read ? <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" /> : null}
        </span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">{item.body}</span>
        <span className="mt-1 block text-[10px] uppercase tracking-wide text-muted-foreground/80">
          {formatRelativeTime(item.createdAt, language)}
        </span>
      </span>
    </button>
  );
}

/** Zone: notification drawer, isolated behind its own error boundary. */
export function NotificationDrawer() {
  const { t } = useTranslation();
  const open = useUiStore((state) => state.isNotificationsOpen);
  const setOpen = useUiStore((state) => state.setNotificationsOpen);
  const items = useNotificationStore((state) => state.items);
  const markAllRead = useNotificationStore((state) => state.markAllRead);
  const unread = useNotificationStore(selectUnreadCount);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="pr-12">
          <div className="flex items-center gap-2">
            <SheetTitle>{t('shell.notifications')}</SheetTitle>
            {unread > 0 ? <Badge variant="count">{unread}</Badge> : null}
          </div>
          <SheetDescription>Real-time events streamed with tenant-scoped authentication.</SheetDescription>
        </SheetHeader>

        <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            {unread} {t('shell.unread')}
          </span>
          <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={markAllRead} disabled={unread === 0}>
            <CheckCheck />
            {t('shell.markAllRead')}
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <NotificationBoundary>
            {items.length === 0 ? (
              <EmptyState icon="Inbox" title={t('shell.emptyNotifications')} body="New approvals, alerts and mentions appear here." />
            ) : (
              <div>
                {items.map((item) => (
                  <NotificationRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </NotificationBoundary>
        </ScrollArea>

        <SheetFooter>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <Inbox className="size-3.5" />
            Single SSE connection per tab · X-Tenant-ID scoped
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
