'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ShellStore {
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
}

export const useShellStore = create<ShellStore>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileDrawerOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (v: boolean) => set({ sidebarCollapsed: v }),
      openDrawer: () => set({ mobileDrawerOpen: true }),
      closeDrawer: () => set({ mobileDrawerOpen: false }),
    }),
    {
      name: 'uxcertify-shell',
      partialize: (s: ShellStore) => ({ sidebarCollapsed: s.sidebarCollapsed }),
    }
  )
);
