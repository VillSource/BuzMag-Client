import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ChatAttachment } from '@/modules/chat/types/chat.types';

export interface TypingEntry {
  userId: string;
  expiresAt: number;
}

interface ChatState {
  // RAM-only runtime state
  typingByChannel: Record<string, TypingEntry[]>;
  readReceiptsByChannel: Record<string, Record<string, string>>;
  editingMessageId: string | null;
  mobileView: 'nav' | 'chat';
  previewAttachment: ChatAttachment | null;

  // Persisted UI preferences
  channelsSectionOpen: boolean;
  dmsSectionOpen: boolean;
  showArchivedChannels: boolean;

  addTypingUser: (channelId: string, userId: string, ttlMs?: number) => void;
  removeTypingUser: (channelId: string, userId: string) => void;
  pruneExpiredTyping: () => void;
  setMemberReadReceipt: (channelId: string, userId: string, lastReadMessageId: string) => void;
  hydrateChannelReadReceipts: (
    channelId: string,
    members: ReadonlyArray<{ userId: string; lastReadMessageId: string | null }>,
  ) => void;
  setEditingMessageId: (id: string | null) => void;
  setMobileView: (view: 'nav' | 'chat') => void;
  setPreviewAttachment: (att: ChatAttachment | null) => void;
  toggleChannelsSection: () => void;
  toggleDmsSection: () => void;
  setShowArchivedChannels: (show: boolean) => void;
  resetRuntimeState: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      typingByChannel: {},
      readReceiptsByChannel: {},
      editingMessageId: null,
      mobileView: 'nav',
      previewAttachment: null,

      channelsSectionOpen: true,
      dmsSectionOpen: true,
      showArchivedChannels: false,

      addTypingUser: (channelId, userId, ttlMs = 4500) =>
        set((state) => {
          const now = Date.now();
          const current = (state.typingByChannel[channelId] ?? []).filter(
            (entry) => entry.expiresAt > now && entry.userId !== userId,
          );
          return {
            typingByChannel: {
              ...state.typingByChannel,
              [channelId]: [...current, { userId, expiresAt: now + ttlMs }],
            },
          };
        }),

      removeTypingUser: (channelId, userId) =>
        set((state) => {
          const current = state.typingByChannel[channelId];
          if (!current?.length) return state;
          const next = current.filter((e) => e.userId !== userId);
          return {
            typingByChannel: {
              ...state.typingByChannel,
              [channelId]: next,
            },
          };
        }),

      pruneExpiredTyping: () =>
        set((state) => {
          const now = Date.now();
          let changed = false;
          const next: Record<string, TypingEntry[]> = {};
          for (const [chId, list] of Object.entries(state.typingByChannel)) {
            const alive = list.filter((e) => e.expiresAt > now);
            if (alive.length !== list.length) changed = true;
            if (alive.length > 0) next[chId] = alive;
          }
          return changed ? { typingByChannel: next } : state;
        }),

      setMemberReadReceipt: (channelId, userId, lastReadMessageId) =>
        set((state) => ({
          readReceiptsByChannel: {
            ...state.readReceiptsByChannel,
            [channelId]: {
              ...(state.readReceiptsByChannel[channelId] ?? {}),
              [userId]: lastReadMessageId,
            },
          },
        })),

      hydrateChannelReadReceipts: (channelId, members) =>
        set((state) => {
          const existing = { ...(state.readReceiptsByChannel[channelId] ?? {}) };
          let changed = false;
          for (const member of members) {
            if (member.lastReadMessageId && !existing[member.userId]) {
              existing[member.userId] = member.lastReadMessageId;
              changed = true;
            }
          }
          if (!changed) return state;
          return {
            readReceiptsByChannel: {
              ...state.readReceiptsByChannel,
              [channelId]: existing,
            },
          };
        }),

      setEditingMessageId: (editingMessageId) => set({ editingMessageId }),
      setMobileView: (mobileView) => set({ mobileView }),
      setPreviewAttachment: (previewAttachment) => set({ previewAttachment }),
      toggleChannelsSection: () =>
        set((state) => ({ channelsSectionOpen: !state.channelsSectionOpen })),
      toggleDmsSection: () =>
        set((state) => ({ dmsSectionOpen: !state.dmsSectionOpen })),
      setShowArchivedChannels: (showArchivedChannels) => set({ showArchivedChannels }),

      resetRuntimeState: () =>
        set({
          typingByChannel: {},
          readReceiptsByChannel: {},
          editingMessageId: null,
          previewAttachment: null,
        }),
    }),
    {
      name: 'buzmag.chat.prefs',
      storage: createJSONStorage(() => window.localStorage),
      partialize: (state) => ({
        channelsSectionOpen: state.channelsSectionOpen,
        dmsSectionOpen: state.dmsSectionOpen,
        showArchivedChannels: state.showArchivedChannels,
      }),
    },
  ),
);
