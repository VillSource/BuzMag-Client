import { useEffect } from 'react';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { RUNTIME_CONFIG } from '@/core/utils/env';

interface StreamEnvelope {
  type?: string;
  badgeKey?: string;
  badgeValue?: number;
  title?: string;
  body?: string;
  href?: string;
  kind?: 'billing' | 'inventory' | 'people' | 'system' | 'approval';
}

const DEMO_EVENTS: StreamEnvelope[] = [
  {
    type: 'badge_update',
    badgeKey: 'badge:invoices',
    badgeValue: 4,
    title: 'New tax invoice requires review',
    body: 'INV-2026-0152 from Aster Foods was submitted automatically.',
    href: '/accounting/invoices?tab=due',
    kind: 'billing',
  },
  {
    type: 'badge_update',
    badgeKey: 'badge:orders',
    badgeValue: 2,
    title: 'Supplier confirmed delivery window',
    body: 'PO-2026-0338 will arrive at Bangkok DC on 12 Nov.',
    href: '/procurement/orders',
    kind: 'approval',
  },
  {
    type: 'badge_update',
    badgeKey: 'badge:leave',
    badgeValue: 3,
    title: 'Leave request escalated to you',
    body: 'Pimchanok T. requested 3 days of personal leave.',
    href: '/hrm/leave?tab=pending',
    kind: 'people',
  },
];

/**
 * One authenticated SSE stream (badges + notifications).
 *
 * Without a backend, a deterministic demo ticker drives the same store actions so
 * the real-time UX is visible end to end.
 */
export function useShellSSE() {
  const status = useShellConfigStore((state) => state.status);
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);

  useEffect(() => {
    if (status !== 'ready') return;

    if (RUNTIME_CONFIG.useMockApi) {
      if (!RUNTIME_CONFIG.enableDemoStream) return;
      let index = 0;
      const timer = window.setInterval(() => {
        const template = DEMO_EVENTS[index % DEMO_EVENTS.length];
        index += 1;
        const store = useNotificationStore.getState();
        if (template.badgeKey && typeof template.badgeValue === 'number') {
          store.setBadge(template.badgeKey, template.badgeValue);
        }
        store.pushNotification({
          id: 'live-' + Date.now(),
          title: template.title ?? 'Workspace update',
          body: template.body ?? '',
          createdAt: new Date().toISOString(),
          read: false,
          kind: template.kind ?? 'system',
          href: template.href,
        });
      }, 32000);
      return () => window.clearInterval(timer);
    }

    const controller = new AbortController();
    void fetchEventSource(RUNTIME_CONFIG.apiBaseUrl + '/api/notifications/stream', {
      headers: {
        Accept: 'text/event-stream',
        'X-Tenant-ID': tenantId,
        'Accept-Language': language,
      },
      signal: controller.signal,
      openWhenHidden: true,
      onmessage(event) {
        if (!event.data) return;
        try {
          const payload = JSON.parse(event.data) as StreamEnvelope;
          const store = useNotificationStore.getState();
          if (payload.badgeKey && typeof payload.badgeValue === 'number') {
            store.setBadge(payload.badgeKey, payload.badgeValue);
          }
          if (payload.title) {
            store.pushNotification({
              id: 'sse-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
              title: payload.title,
              body: payload.body ?? '',
              createdAt: new Date().toISOString(),
              read: false,
              kind: payload.kind ?? 'system',
              href: payload.href,
            });
          }
        } catch {
          // Malformed frames are ignored; the stream stays open.
        }
      },
      onerror() {
        throw new Error('notification stream unavailable');
      },
    }).catch(() => undefined);

    return () => controller.abort();
  }, [status, tenantId, language]);
}
