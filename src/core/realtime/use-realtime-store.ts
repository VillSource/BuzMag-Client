import { create } from 'zustand';
import type { PresenceEntry, RealtimeConnectionState } from '@/core/realtime/realtime-contracts';

export interface StoredPresence extends PresenceEntry {
  updatedAt: number;
}

interface RealtimeState {
  connectionState: RealtimeConnectionState;
  lastConnectedAt: string | null;
  lastError: string | null;
  presenceByUserId: Record<string, StoredPresence>;

  setConnectionState: (state: RealtimeConnectionState, error?: string | null) => void;
  mergePresenceSnapshot: (entries: Record<string, PresenceEntry>) => void;
  setUserPresence: (entry: PresenceEntry) => void;
  resetRealtimeState: () => void;
}

export const useRealtimeStore = create<RealtimeState>()((set) => ({
  connectionState: 'idle',
  lastConnectedAt: null,
  lastError: null,
  presenceByUserId: {},

  setConnectionState: (connectionState, error = null) =>
    set((prev) => ({
      connectionState,
      lastError: error,
      lastConnectedAt:
        connectionState === 'connected' ? new Date().toISOString() : prev.lastConnectedAt,
    })),

  mergePresenceSnapshot: (entries) =>
    set((prev) => {
      const now = Date.now();
      const next = { ...prev.presenceByUserId };
      for (const [userId, entry] of Object.entries(entries)) {
        next[userId] = { ...entry, updatedAt: now };
      }
      return { presenceByUserId: next };
    }),

  setUserPresence: (entry) =>
    set((prev) => ({
      presenceByUserId: {
        ...prev.presenceByUserId,
        [entry.userId]: { ...entry, updatedAt: Date.now() },
      },
    })),

  resetRealtimeState: () =>
    set({
      connectionState: 'idle',
      lastConnectedAt: null,
      lastError: null,
      presenceByUserId: {},
    }),
}));
