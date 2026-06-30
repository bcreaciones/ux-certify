'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, Bell, Search, ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useShellStore } from '@/stores/shell';
import { useNotificationsStore } from '@/stores/notifications';
import { ROLE_LABELS, type Role } from '@/types';

interface HeaderProps {
  fullName?: string;
  email?: string;
  role?: Role;
  unreadCount?: number;
  isOwner?: boolean;
}

export function Header({ fullName, email, role, unreadCount = 0, isOwner = false }: HeaderProps) {
  const { openDrawer, sidebarCollapsed } = useShellStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Live unread count from the realtime store; falls back to the server-rendered
  // prop until the store has been seeded (avoids hydration flash).
  const storeUnread = useNotificationsStore((s) => s.unreadCount);
  const storeReady = useNotificationsStore((s) => s.initialized);
  const liveUnread = storeReady ? storeUnread : unreadCount;

  const initials = fullName
    ? fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <header
      className="fixed top-0 left-0 right-0 z-20 h-16 flex items-center"
      style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)' }}
    >
      {/* ── SECCIÓN IZQUIERDA (alineada con el sidebar en desktop) ── */}
      <div
        className={cn(
          'hidden lg:flex items-center px-4 h-full flex-shrink-0 transition-all duration-[var(--duration-slow)]',
          sidebarCollapsed ? 'w-12' : 'w-[236px]'
        )}
      />

      {/* Mobile: hamburger + logo */}
      <div className="lg:hidden flex items-center gap-2 px-4 flex-shrink-0">
        <button
          onClick={openDrawer}
          className="w-9 h-9 flex items-center justify-center rounded-[8px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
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
      </div>

      {/* ── SECCIÓN CENTRAL (search — crece para llenar el espacio) ── */}
      <div className="flex-1 flex items-center justify-center px-4">
        {/* Desktop: barra de búsqueda centrada con ancho máximo */}
        <button
          className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-[8px] w-full max-w-md cursor-text transition-colors hover:bg-[var(--bg-inset)]"
          style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            color: 'var(--text-tertiary)',
          }}
          aria-label="Buscar"
        >
          <Search size={15} className="flex-shrink-0" />
          <span className="text-[14px] flex-1 text-left">Buscar...</span>
          <kbd
            className="text-[11px] px-1.5 py-0.5 rounded-[4px] flex-shrink-0"
            style={{ background: 'var(--border)', color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}
          >
            ⌘K
          </kbd>
        </button>
      </div>

      {/* ── SECCIÓN DERECHA (acciones) ── */}
      <div className="flex items-center gap-1 pr-3">
        {/* Search icon — solo mobile */}
        <button
          className="lg:hidden w-9 h-9 flex items-center justify-center rounded-[8px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          style={{ color: 'var(--text-secondary)' }}
          aria-label="Buscar"
        >
          <Search size={18} />
        </button>

        {/* Campana — solo para owners */}
        {isOwner && (
          <button
            onClick={() => router.push('/notifications')}
            className="w-9 h-9 flex items-center justify-center rounded-[8px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer relative"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Notificaciones"
          >
            <Bell size={18} />
            {liveUnread > 0 && (
              <span
                className="absolute top-1 right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center border-2 text-[9px] font-bold px-0.5"
                style={{ background: 'var(--error)', borderColor: 'var(--bg-surface)', color: '#fff' }}
              >
                {liveUnread > 9 ? '9+' : liveUnread}
              </span>
            )}
          </button>
        )}

        {/* User menu */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            className={cn(
              'flex items-center gap-2 h-9 px-2 rounded-[8px] cursor-pointer',
              'hover:bg-[var(--bg-subtle)] transition-colors',
              userMenuOpen && 'bg-[var(--bg-subtle)]'
            )}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ background: 'var(--accent)', color: 'white' }}
            >
              <span className="text-[11px] font-bold">{initials}</span>
            </div>
            <div className="hidden sm:flex flex-col items-start leading-tight">
              <span className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
                {fullName ?? 'Usuario'}
              </span>
              {role && (
                <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                  {ROLE_LABELS[role]}
                </span>
              )}
            </div>
            <ChevronDown
              size={14}
              className={cn(
                'hidden sm:block transition-transform duration-[var(--duration-fast)]',
                userMenuOpen && 'rotate-180'
              )}
              style={{ color: 'var(--text-tertiary)' }}
            />
          </button>

          {/* Dropdown */}
          {userMenuOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-52 rounded-[8px] py-1 z-50"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-md)',
              }}
            >
              <div className="px-3 py-2 border-b border-[var(--border)]">
                <p className="text-[13px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {fullName ?? 'Usuario'}
                </p>
                <p className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                  {email}
                </p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => { setUserMenuOpen(false); router.push('/settings'); }}
                  className="w-full flex items-center gap-2.5 px-3 h-9 text-[13px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <User size={14} style={{ color: 'var(--text-secondary)' }} />
                  Mi perfil
                </button>
                <button
                  onClick={() => { setUserMenuOpen(false); router.push('/settings'); }}
                  className="w-full flex items-center gap-2.5 px-3 h-9 text-[13px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Settings size={14} style={{ color: 'var(--text-secondary)' }} />
                  Configuración
                </button>
              </div>

              <div className="border-t border-[var(--border)] py-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 h-9 text-[13px] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  style={{ color: 'var(--error)' }}
                >
                  <LogOut size={14} />
                  Cerrar sesión
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
