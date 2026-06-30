'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useShellStore } from '@/stores/shell';
import { NAV_ITEMS } from '@/lib/nav';
import type { Role } from '@/types';

interface MobileDrawerProps {
  role?: Role;
}

export function MobileDrawer({ role }: MobileDrawerProps) {
  const pathname = usePathname();
  const { mobileDrawerOpen, closeDrawer } = useShellStore();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.ownerOnly || role === 'owner'
  );

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          'lg:hidden fixed inset-0 z-40 bg-black/40 transition-opacity duration-[var(--duration-base)]',
          mobileDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        )}
        onClick={closeDrawer}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div
        className={cn(
          'lg:hidden fixed left-0 top-0 h-full w-[280px] z-50 flex flex-col',
          'bg-[var(--bg-surface)] shadow-[var(--shadow-xl)]',
          'transition-transform duration-[var(--duration-slow)]',
          mobileDrawerOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
      >
        {/* Header del drawer */}
        <div
          className="h-16 flex items-center justify-between px-4 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-[6px] flex items-center justify-center"
              style={{ background: 'var(--accent)' }}
            >
              <span className="text-white font-bold text-[13px]">U</span>
            </div>
            <span className="font-semibold text-[15px]" style={{ color: 'var(--text-primary)' }}>
              UX Certify
            </span>
          </div>
          <button
            onClick={closeDrawer}
            className="w-8 h-8 flex items-center justify-center rounded-[8px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-3 px-3">
          <ul className="flex flex-col gap-0.5">
            {visibleItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeDrawer}
                    className={cn(
                      'flex items-center gap-3 rounded-[8px] h-11 px-3',
                      'transition-colors duration-[var(--duration-fast)]',
                      'text-[14px] font-medium',
                      isActive
                        ? 'bg-[var(--accent-subtle)] text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                    )}
                  >
                    <Icon
                      size={18}
                      className="flex-shrink-0"
                      strokeWidth={isActive ? 2.2 : 1.8}
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </>
  );
}
