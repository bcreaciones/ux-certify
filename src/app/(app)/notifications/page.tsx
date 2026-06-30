import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { NotificationsClient } from '@/components/notifications/notifications-client';
import type { Notification } from '@/types/notifications';

export default async function NotificationsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('role').eq('id', user.id).single();

  if (profile?.role !== 'owner') redirect('/dashboard');

  const { data: rawNotifs } = await admin
    .from('notifications')
    .select('*')
    .eq('to_user_id', user.id)
    .order('created_at', { ascending: false });

  const notifs = rawNotifs ?? [];

  const fromUserIds = [...new Set(notifs.map((n: any) => n.from_user_id).filter(Boolean))];
  const flowIds = [...new Set(notifs.map((n: any) => n.flow_id).filter(Boolean))];
  const projectIds = [...new Set(notifs.map((n: any) => n.project_id).filter(Boolean))];

  const [{ data: profileRows }, { data: flowRows }, { data: projectRows }] = await Promise.all([
    fromUserIds.length > 0 ? admin.from('profiles').select('id, full_name').in('id', fromUserIds) : { data: [] },
    flowIds.length > 0 ? admin.from('flows').select('id, name').in('id', flowIds) : { data: [] },
    projectIds.length > 0 ? admin.from('projects').select('id, name').in('id', projectIds) : { data: [] },
  ]);

  const profileMap = new Map((profileRows ?? []).map((p: any) => [p.id, p.full_name]));
  const flowMap = new Map((flowRows ?? []).map((f: any) => [f.id, f.name]));
  const projectMap = new Map((projectRows ?? []).map((p: any) => [p.id, p.name]));

  const enriched: Notification[] = notifs.map((n: any) => ({
    ...n,
    from_user_name: profileMap.get(n.from_user_id) ?? 'Alguien',
    flow_name: flowMap.get(n.flow_id) ?? '—',
    project_name: projectMap.get(n.project_id) ?? '—',
  }));

  return <NotificationsClient notifications={enriched} />;
}
