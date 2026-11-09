/**
 * Cross-tab shell context synchronisation.
 *
 * Tenant and impersonation live in headers (never in the URL), so two open tabs
 * could otherwise disagree about their effective context. Every change is
 * broadcast on a single named channel; sibling tabs re-hydrate and drop caches.
 */

export const SHELL_SYNC_CHANNEL = 'buzmag_shell_sync';

export interface ShellContextMessage {
  type: 'context-changed';
  tenantId: string;
  impersonatedUserId: string | null;
  source: string;
  at: number;
}

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channel) {
    channel = new BroadcastChannel(SHELL_SYNC_CHANNEL);
  }
  return channel;
}

export const TAB_ID = `tab-${Math.random().toString(36).slice(2, 10)}`;

export function publishContextChange(payload: {
  tenantId: string;
  impersonatedUserId: string | null;
}): void {
  const bus = getChannel();
  if (!bus) return;
  const message: ShellContextMessage = {
    type: 'context-changed',
    tenantId: payload.tenantId,
    impersonatedUserId: payload.impersonatedUserId,
    source: TAB_ID,
    at: Date.now(),
  };
  bus.postMessage(message);
}

export function subscribeToContextChanges(handler: (message: ShellContextMessage) => void): () => void {
  const bus = getChannel();
  if (!bus) return () => undefined;
  const listener = (event: MessageEvent<ShellContextMessage>) => {
    if (!event.data || event.data.type !== 'context-changed') return;
    if (event.data.source === TAB_ID) return;
    handler(event.data);
  };
  bus.addEventListener('message', listener);
  return () => bus.removeEventListener('message', listener);
}
