'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { useToastStore } from '@/stores/toast';
import { useNotificationsStore } from '@/stores/notifications';
import type { Notification } from '@/types/notifications';

interface NotificationsClientProps {
  notifications: Notification[];
}

export function NotificationsClient({ notifications: initial }: NotificationsClientProps) {
  const router = useRouter();
  const { addToast } = useToastStore();
  const decrement = useNotificationsStore((s) => s.decrement);
  const sync = useNotificationsStore((s) => s.sync);
  const [notifications, setNotifications] = useState<Notification[]>(initial);

  // Re-sync when the server re-renders this page (e.g. a realtime refresh
  // brought in a newly-arrived notification).
  useEffect(() => {
    setNotifications(initial);
  }, [initial]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    if (target && !target.read) decrement(); // instant bell feedback
    const res = await fetch(`/api/notifications/${id}`, { method: 'PATCH' });
    if (res.ok) setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    sync(0); // instant bell feedback
    await Promise.all(unread.map((n) => fetch(`/api/notifications/${n.id}`, { method: 'PATCH' })));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    addToast('Todas marcadas como leídas', 'success');
  };

  const handleGoToFlow = (n: Notification) => {
    markRead(n.id);
    if (n.flow_id && n.project_id) {
      router.push(`/certifications/projects/${n.project_id}/flows/${n.flow_id}`);
    }
  };

  const initials = (name: string) => {
    const parts = name.trim().split(' ');
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="mono-label mb-0.5" style={{ color: 'var(--accent-text)' }}>Notificaciones</p>
          <h1 className="text-[28px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Notificaciones
            {unreadCount > 0 && (
              <span
                className="ml-2 text-[14px] font-semibold px-2 py-0.5 rounded-full align-middle"
                style={{ background: 'var(--error)', color: '#fff' }}
              >
                {unreadCount}
              </span>
            )}
          </h1>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 px-3 py-2 rounded-[6px] text-[13px] font-medium transition-colors hover:bg-[var(--bg-subtle)]"
            style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
          >
            <CheckCheck size={14} /> Marcar todas como leídas
          </button>
        )}
      </div>

      {/* Empty state */}
      {notifications.length === 0 && (
        <div
          className="flex flex-col items-center justify-center gap-4 rounded-[12px] py-24 text-center"
          style={{ border: '2px dashed var(--border)' }}
        >
          <div className="w-16 h-16 rounded-[12px] flex items-center justify-center" style={{ background: 'var(--bg-subtle)' }}>
            <Bell size={28} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <p className="text-[17px] font-semibold" style={{ color: 'var(--text-primary)' }}>Sin notificaciones</p>
          <p className="text-[14px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
            Cuando un colaborador solicite una recertificación aparecerá aquí.
          </p>
        </div>
      )}

      {/* List */}
      {notifications.length > 0 && (
        <div className="flex flex-col gap-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className="flex items-start gap-4 p-4 rounded-[10px] transition-colors"
              style={{
                background: n.read ? 'var(--bg-surface)' : 'var(--accent-subtle)',
                border: `1px solid ${n.read ? 'var(--border)' : 'var(--accent)'}`,
              }}
            >
              {/* Avatar */}
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-[13px] font-bold"
                style={{ background: 'var(--accent)', color: '#fff' }}
              >
                {initials(n.from_user_name ?? 'A')}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-[14px] font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
                  <span style={{ color: 'var(--accent-text)' }}>{n.from_user_name}</span>
                  {' '}solicitó una recertificación de{' '}
                  <strong>{n.flow_name}</strong>
                  {n.project_name && n.project_name !== '—' && (
                    <span style={{ color: 'var(--text-secondary)' }}> — {n.project_name}</span>
                  )}
                </p>
                {n.message && (
                  <p className="text-[13px] mt-1 italic" style={{ color: 'var(--text-secondary)' }}>
                    "{n.message}"
                  </p>
                )}
                <p className="text-[12px] mt-1.5" style={{ color: 'var(--text-tertiary)' }}>
                  {relativeTime(n.created_at)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleGoToFlow(n)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-[13px] font-medium"
                  style={{ background: 'var(--accent)', color: '#fff' }}
                >
                  <RefreshCw size={13} /> Iniciar recertificación
                </button>
                {!n.read && (
                  <button
                    onClick={() => markRead(n.id)}
                    className="px-2.5 py-1.5 rounded-[6px] text-[12px] hover:bg-[var(--bg-subtle)] transition-colors"
                    style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                  >
                    Descartar
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
