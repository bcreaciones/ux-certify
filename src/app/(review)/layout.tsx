import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ReviewShell } from '@/components/review/review-shell';

export default async function ReviewLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single();

  // Owners and reviewers belong in the main app
  if (profile?.role === 'owner' || profile?.role === 'reviewer') redirect('/dashboard');

  // Notifications for this collaborator (QA hand-offs from design)
  const { data: rawNotifs } = await admin
    .from('notifications')
    .select('*')
    .eq('to_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  const notifs = rawNotifs ?? [];
  const fromUserIds = [...new Set(notifs.map((n: any) => n.from_user_id).filter(Boolean))];
  const flowIds = [...new Set(notifs.map((n: any) => n.flow_id).filter(Boolean))];

  const [{ data: profileRows }, { data: flowRows }] = await Promise.all([
    fromUserIds.length > 0 ? admin.from('profiles').select('id, full_name').in('id', fromUserIds) : { data: [] },
    flowIds.length > 0 ? admin.from('flows').select('id, name').in('id', flowIds) : { data: [] },
  ]);
  const profileMap = new Map((profileRows ?? []).map((p: any) => [p.id, p.full_name]));
  const flowMap = new Map((flowRows ?? []).map((f: any) => [f.id, f.name]));

  const notifications = notifs.map((n: any) => ({
    ...n,
    from_user_name: profileMap.get(n.from_user_id) ?? 'Diseño',
    flow_name: flowMap.get(n.flow_id) ?? '—',
  }));
  const unreadCount = notifications.filter((n: any) => !n.read).length;

  return (
    <ReviewShell
      fullName={profile?.full_name}
      email={user.email}
      userId={user.id}
      notifications={notifications}
      unreadCount={unreadCount}
    >
      {children}
    </ReviewShell>
  );
}
