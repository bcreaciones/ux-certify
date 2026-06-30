'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LogOut, ChevronDown, Bell, CheckCheck } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { NotificationsRealtime } from '@/components/notifications/notifications-realtime';
import { useNotificationsStore } from '@/stores/notifications';
import type { Notification } from '@/types/notifications';

interface ReviewShellProps {
  fullName?: string | null;
  email?: string;
  userId?: string;
  notifications?: Notification[];
  unreadCount?: number;
  children: React.ReactNode;
}

export function ReviewShell({ fullName, email, userId, notifications = [], unreadCount = 0, children }: ReviewShellProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);
  const decrement = useNotificationsStore((s) => s.decrement);
  const sync = useNotificationsStore((s) => s.sync);
  const storeUnread = useNotificationsStore((s) => s.unreadCount);
  const storeReady = useNotificationsStore((s) => s.initialized);
  const liveUnread = storeReady ? storeUnread : unreadCount;

  useEffect(() => {
    if (!bellOpen) return;
    const handle = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [bellOpen]);

  const openNotif = async (n: Notification) => {
    setBellOpen(false);
    if (!n.read) {
      decrement();
      fetch(`/api/notifications/${n.id}`, { method: 'PATCH' }).catch(() => {});
    }
    if (n.certification_id) router.push(`/review/${n.certification_id}`);
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    sync(0);
    await Promise.all(unread.map((n) => fetch(`/api/notifications/${n.id}`, { method: 'PATCH' })));
    router.refresh();
  };

  const initials = (fullName ?? email ?? '?')
    .trim()
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-page)' }}>
      {userId && <NotificationsRealtime userId={userId} initialUnread={unreadCount} />}
      {/* Minimal header */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6"
        style={{
          height: 56,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[11px] font-bold text-white"
            style={{ background: 'var(--accent)' }}
          >
            UX
          </div>
          <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            UX Certify
          </span>
          <span
            className="ml-2 text-[11px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
          >
            Portal de revisión
          </span>
        </div>

        <div className="flex items-center gap-1">
        {/* Notifications bell */}
        <div className="relative" ref={bellRef}>
          <button
            onClick={() => setBellOpen((v) => !v)}
            className="w-9 h-9 flex items-center justify-center rounded-[8px] hover:bg-[var(--bg-subtle)] transition-colors relative"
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

          {bellOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-80 max-w-[calc(100vw-2rem)] rounded-[10px] py-1 shadow-lg z-50"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between px-3 py-2 border-b" style={{ borderColor: 'var(--border)' }}>
                <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>Notificaciones</span>
                {liveUnread > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-[11px] font-medium hover:opacity-70"
                    style={{ color: 'var(--accent-text)' }}
                  >
                    <CheckCheck size={12} /> Marcar leídas
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Bell size={24} className="mx-auto mb-2" style={{ color: 'var(--text-tertiary)' }} />
                  <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>Sin notificaciones</p>
                </div>
              ) : (
                <div className="max-h-80 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => openNotif(n)}
                      className="w-full text-left px-3 py-2.5 hover:bg-[var(--bg-subtle)] transition-colors flex gap-2.5"
                      style={{ background: n.read ? 'transparent' : 'var(--accent-subtle)' }}
                    >
                      {!n.read && (
                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: 'var(--accent)' }} />
                      )}
                      <div className={`flex-1 min-w-0 ${n.read ? 'pl-4' : ''}`}>
                        <p className="text-[13px] leading-snug" style={{ color: 'var(--text-primary)' }}>
                          <span style={{ color: 'var(--accent-text)' }}>{n.from_user_name}</span>
                          {' '}te envió un QA para revisar en{' '}
                          <strong>{n.flow_name}</strong>
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                          {relativeTime(n.created_at)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] hover:bg-[var(--bg-subtle)] transition-colors"
            style={{ color: 'var(--text-primary)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
              style={{ background: 'var(--accent)' }}
            >
              {initials}
            </div>
            <span className="text-[13px] hidden sm:block">{fullName ?? email}</span>
            <ChevronDown size={14} style={{ color: 'var(--text-tertiary)' }} />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-44 rounded-[8px] py-1 shadow-lg z-50"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            >
              <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{fullName}</p>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
                style={{ color: 'var(--error)' }}
              >
                <LogOut size={13} /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
