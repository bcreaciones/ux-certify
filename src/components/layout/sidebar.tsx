'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useShellStore } from '@/stores/shell';
import { NAV_ITEMS } from '@/lib/nav';
import type { Role } from '@/types';

interface SidebarProps {
  role?: Role;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const { sidebarCollapsed, toggleSidebar } = useShellStore();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || role === 'owner'
  );

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col fixed left-0 top-0 h-screen z-30',
        'bg-[var(--bg-surface)] border-r border-[var(--border)]',
        'transition-all duration-[var(--duration-slow)]',
        sidebarCollapsed ? 'w-12' : 'w-[236px]'
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          'h-16 flex items-center border-b border-[var(--border)] flex-shrink-0',
          sidebarCollapsed ? 'justify-center px-0' : 'px-4 gap-2'
        )}
      >
        <div
          className="w-7 h-7 rounded-[6px] flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--accent)' }}
        >
          <span className="text-white font-bold text-[13px]">U</span>
        </div>
        {!sidebarCollapsed && (
          <span
            className="font-semibold text-[15px] whitespace-nowrap overflow-hidden"
            style={{ color: 'var(--text-primary)' }}
          >
            UX Certify
          </span>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2">
        <ul className="flex flex-col gap-0.5">
          {visibleItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-[8px] h-10 px-2',
                    'transition-colors duration-[var(--duration-fast)]',
                    'text-[14px] font-medium whitespace-nowrap',
                    isActive
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
                    sidebarCollapsed && 'justify-center px-0'
                  )}
                >
                  <Icon
                    size={18}
                    className="flex-shrink-0"
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Collapse toggle */}
      <div className="p-2 border-t border-[var(--border)] flex-shrink-0">
        <button
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          className={cn(
            'w-full h-9 flex items-center gap-2 rounded-[8px] px-2',
            'text-[13px] text-[var(--text-tertiary)] hover:text-[var(--text-secondary)]',
            'hover:bg-[var(--bg-subtle)] transition-colors duration-[var(--duration-fast)] cursor-pointer',
            sidebarCollapsed && 'justify-center px-0'
          )}
        >
          {sidebarCollapsed ? <ChevronRight size={16} /> : (
            <>
              <ChevronLeft size={16} />
              <span>Colapsar</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
