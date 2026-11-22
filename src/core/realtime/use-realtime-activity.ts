import { useEffect, useMemo, useRef } from 'react';
import { useQueries } from '@tanstack/react-query';
import { getPresence } from '@/core/api/generated/clients/villsourceBuzMagApi/getPresence';
import { normalizePresenceEvent, normalizePresenceSnapshot } from '@/core/realtime/presence-adapter';
import {
  REALTIME_EVENTS,
  type PresenceEntry,
  type WireChatMessageCreated,
} from '@/core/realtime/realtime-contracts';
import { realtimeHub, type RealtimeEventHandler } from '@/core/realtime/realtime-hub';
import { useRealtimeStore } from '@/core/realtime/use-realtime-store';
import { useNotificationStore } from '@/core/store/use-notification-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useMockDomainApis } from '@/core/utils/env';

const PRESENCE_BATCH_SIZE = 50;

/**
 * Subscribe safely to a SignalR target (or list of targets) on the global
 * `/api/v1/realtime/hub` connection using a latest-ref callback.
 */
export function useRealtimeEvent(
  targetOrTargets: string | readonly string[],
  handler: RealtimeEventHandler,
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  const key = Array.isArray(targetOrTargets) ? targetOrTargets.join('|') : targetOrTargets;

  useEffect(() => {
    const targets = Array.isArray(targetOrTargets) ? targetOrTargets : [targetOrTargets];
    return realtimeHub.subscribe(targets, (payload, target) => {
      handlerRef.current(payload, target);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/**
 * Global Realtime Activity mounted once in `ShellRuntime`.
 * Maintains the single `/api/v1/realtime/hub` connection per tenant/user session,
 * handles presence push updates, and updates global Chat unread badge when
 * messages arrive while the user is browsing other modules.
 */
export function useRealtimeActivity(): void {
  const status = useShellConfigStore((state) => state.status);
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const effectiveUserId = impersonatedUserId ?? userId;

  useEffect(() => {
    if (status !== 'ready') return;

    useRealtimeStore.getState().resetRealtimeState();
    void realtimeHub.connect({ tenantId, language, effectiveUserId });

    const unsubPresence = realtimeHub.subscribe(
      REALTIME_EVENTS.presenceChanged,
      (payload, target) => {
        const entry = normalizePresenceEvent(payload, target);
        if (entry) {
          useRealtimeStore.getState().setUserPresence(entry);
        }
      },
    );

    const unsubChatBackground = realtimeHub.subscribe(
      REALTIME_EVENTS.chatMessageCreated,
      (payload) => {
        if (typeof window !== 'undefined' && window.location.pathname.startsWith('/chat')) {
          return;
        }
        const msg = payload as Partial<WireChatMessageCreated> | null;
        if (!msg || typeof msg !== 'object') return;
        if (msg.authorUserId && msg.authorUserId === effectiveUserId) return;

        const notif = useNotificationStore.getState();
        const current = notif.badges['badge:chat'] ?? 0;
        notif.setBadge('badge:chat', current + 1);
      },
    );

    return () => {
      unsubPresence();
      unsubChatBackground();
      void realtimeHub.disconnect();
    };
  }, [status, tenantId, language, effectiveUserId]);
}

function buildMockPresence(userIds: readonly string[]): Record<string, PresenceEntry> {
  const result: Record<string, PresenceEntry> = {};
  for (const id of userIds) {
    // Deterministic mock online pattern for demo users
    const isOnline =
      id === 'usr_alex' ||
      id === 'usr_sarah' ||
      id === 'usr_narin' ||
      id === 'usr_priya' ||
      id.endsWith('a') ||
      id.endsWith('0') ||
      id.endsWith('2') ||
      id.endsWith('4');
    result[id] = {
      userId: id,
      isOnline,
      lastSeenAtUtc: isOnline ? null : new Date(Date.now() - 18 * 60_000).toISOString(),
    };
  }
  return result;
}

/**
 * Batched, tenant-scoped presence lookup using Kubb's `GET /api/v1/realtime/presence`.
 * Automatically merges snapshot results into `useRealtimeStore.presenceByUserId`.
 */
export function usePresenceLookup(userIds: readonly string[]): Record<string, PresenceEntry> {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const effectiveUserId = impersonatedUserId ?? userId;
  const presenceByUserId = useRealtimeStore((state) => state.presenceByUserId);

  const uniqueIds = useMemo(() => {
    const set = new Set<string>();
    for (const id of userIds) {
      if (id && id.trim().length > 0 && id !== 'anonymous') {
        set.add(id.trim());
      }
    }
    return Array.from(set).sort();
  }, [userIds]);

  const chunks = useMemo(() => {
    const out: string[][] = [];
    for (let i = 0; i < uniqueIds.length; i += PRESENCE_BATCH_SIZE) {
      out.push(uniqueIds.slice(i, i + PRESENCE_BATCH_SIZE));
    }
    return out;
  }, [uniqueIds]);

  const queries = useQueries({
    queries: chunks.map((chunk) => {
      const joined = chunk.join(',');
      return {
        queryKey: [
          { tenantId, language, effectiveUserId },
          { url: '/api/v1/realtime/presence' },
          { userIds: joined },
        ] as const,
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          if (useMockDomainApis()) {
            return buildMockPresence(chunk);
          }
          const res = await getPresence({ query: { userIds: joined }, signal });
          return normalizePresenceSnapshot(res.data, chunk);
        },
        staleTime: 45_000,
        refetchInterval: 60_000,
        refetchIntervalInBackground: false,
        retry: 1,
        enabled: chunk.length > 0,
      };
    }),
  });

  const mergeKey = queries
    .map((q) => (q.dataUpdatedAt ? `${q.dataUpdatedAt}` : '0'))
    .join('|');

  useEffect(() => {
    const merged: Record<string, PresenceEntry> = {};
    let hasEntries = false;
    for (const q of queries) {
      if (q.data) {
        Object.assign(merged, q.data);
        hasEntries = true;
      }
    }
    if (hasEntries) {
      useRealtimeStore.getState().mergePresenceSnapshot(merged);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mergeKey]);

  return presenceByUserId;
}
