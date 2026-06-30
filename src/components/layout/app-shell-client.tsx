'use client';

import { useShellStore } from '@/stores/shell';
import { cn } from '@/lib/utils';

export function AppShellClient({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed } = useShellStore();

  return (
    <main
      className={cn(
        'pt-16 min-h-screen',
        'transition-all duration-[var(--duration-slow)]',
        sidebarCollapsed ? 'lg:pl-12' : 'lg:pl-[236px]'
      )}
    >
      <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-8 max-w-[1440px] mx-auto">
        {children}
      </div>
    </main>
  );
}
