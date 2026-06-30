'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useNotificationsStore } from '@/stores/notifications';
import { useToastStore } from '@/stores/toast';

interface NotificationsRealtimeProps {
  userId: string;
  initialUnread: number;
}

const TYPE_MESSAGE: Record<string, string> = {
  recert_request: 'Recibiste una solicitud de recertificación',
  qa_to_dev: 'Diseño te envió un QA para revisar',
};

/**
 * Headless client component. Subscribes to Supabase Realtime for the current
 * user's notifications and keeps the bell badge live without page refreshes:
 *  - INSERT  → optimistic +1, toast, and a server refresh to reconcile data
 *  - UPDATE  → server refresh (e.g. mark-as-read changes the count)
 * The server-computed `initialUnread` stays authoritative: whenever it changes
 * (after a refresh) we re-sync the store to it.
 */
export function NotificationsRealtime({ userId, initialUnread }: NotificationsRealtimeProps) {
  const router = useRouter();
  const sync = useNotificationsStore((s) => s.sync);
  const bump = useNotificationsStore((s) => s.bump);
  const addToast = useToastStore((s) => s.addToast);

  // Keep the badge reconciled with the server value
  useEffect(() => {
    sync(initialUnread);
  }, [initialUnread, sync]);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `to_user_id=eq.${userId}` },
        (payload) => {
          const type = (payload.new as { type?: string })?.type ?? '';
          bump();
          addToast(TYPE_MESSAGE[type] ?? 'Tienes una nueva notificación', 'info');
          router.refresh();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `to_user_id=eq.${userId}` },
        () => {
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, bump, addToast, router]);

  return null;
}
