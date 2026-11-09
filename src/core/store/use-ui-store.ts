import { create } from 'zustand';

interface UiState {
  isCommandOpen: boolean;
  isNotificationsOpen: boolean;
  isMobileMoreOpen: boolean;
  isShortcutsOpen: boolean;

  openCommand: () => void;
  closeCommand: () => void;
  toggleCommand: () => void;
  setNotificationsOpen: (open: boolean) => void;
  toggleNotifications: () => void;
  setMobileMoreOpen: (open: boolean) => void;
  setShortcutsOpen: (open: boolean) => void;
  closeOverlays: () => void;
}

export const useUiStore = create<UiState>()((set) => ({
  isCommandOpen: false,
  isNotificationsOpen: false,
  isMobileMoreOpen: false,
  isShortcutsOpen: false,

  openCommand: () => set({ isCommandOpen: true }),
  closeCommand: () => set({ isCommandOpen: false }),
  toggleCommand: () => set((state) => ({ isCommandOpen: !state.isCommandOpen })),
  setNotificationsOpen: (open) => set({ isNotificationsOpen: open }),
  toggleNotifications: () => set((state) => ({ isNotificationsOpen: !state.isNotificationsOpen })),
  setMobileMoreOpen: (open) => set({ isMobileMoreOpen: open }),
  setShortcutsOpen: (open) => set({ isShortcutsOpen: open }),
  closeOverlays: () =>
    set({ isCommandOpen: false, isNotificationsOpen: false, isMobileMoreOpen: false, isShortcutsOpen: false }),
}));
