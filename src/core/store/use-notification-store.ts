import { create } from 'zustand';
import type { BadgeMap, NotificationItem } from '@/core/api/contracts';
import { INITIAL_BADGES } from '@/core/api/fixtures';
import { useMockDomainApis } from '@/core/utils/env';

interface NotificationState {
  items: NotificationItem[];
  badges: BadgeMap;
  hydrated: boolean;
  hydrate: (items: NotificationItem[]) => void;
  pushNotification: (item: NotificationItem) => void;
  setBadge: (key: string, value: number) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
}

export const useNotificationStore = create<NotificationState>()((set) => ({
  items: [],
  badges: {
    ...INITIAL_BADGES,
    'badge:chat': useMockDomainApis() ? (INITIAL_BADGES['badge:chat'] ?? 0) : 0,
  },
  hydrated: false,

  hydrate: (items) => set({ items, hydrated: true }),

  pushNotification: (item) =>
    set((state) => ({
      items: [item, ...state.items].slice(0, 40),
    })),

  setBadge: (key, value) =>
    set((state) => ({
      badges: { ...state.badges, [key]: Math.max(0, value) },
    })),

  markRead: (id) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
    })),

  markAllRead: () =>
    set((state) => ({
      items: state.items.map((item) => ({ ...item, read: true })),
    })),
}));

export const selectUnreadCount = (state: NotificationState): number =>
  state.items.reduce((total, item) => (item.read ? total : total + 1), 0);

export const selectBadgeTotal = (state: NotificationState): number =>
  Object.values(state.badges).reduce((total, value) => total + value, 0);
