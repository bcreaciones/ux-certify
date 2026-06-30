'use client';

import { create } from 'zustand';

interface NotificationsStore {
  /** Live unread count shown in the bell badge. */
  unreadCount: number;
  /** True once the store has been seeded from the server value. */
  initialized: boolean;
  /** Set the authoritative count (from server) and mark initialized. */
  sync: (n: number) => void;
  /** Optimistic +1 the instant a realtime INSERT arrives. */
  bump: () => void;
  /** Optimistic -1 when the user marks a notification as read. */
  decrement: () => void;
}

export const useNotificationsStore = create<NotificationsStore>((set) => ({
  unreadCount: 0,
  initialized: false,
  sync: (n) => set({ unreadCount: Math.max(0, n), initialized: true }),
  bump: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
  decrement: () => set((s) => ({ unreadCount: Math.max(0, s.unreadCount - 1) })),
}));
