import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { MobileDrawer } from '@/components/layout/mobile-drawer';
import { AppShellClient } from '@/components/layout/app-shell-client';
import { NotificationsRealtime } from '@/components/notifications/notifications-realtime';
import type { Role } from '@/types';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, role, organization_id')
    .eq('id', user.id)
    .single();

  const role = (profile?.role ?? 'viewer') as Role;
  const isOwner = role === 'owner';

  // Viewers (collaborators) live in the /review portal, not here
  if (role === 'viewer') redirect('/review');

  // Unread notification count for the current user (any role that lives here)
  const { count } = await admin
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('to_user_id', user.id)
    .eq('read', false);
  const unreadCount = count ?? 0;

  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-page)' }}>
      <NotificationsRealtime userId={user.id} initialUnread={unreadCount} />
      <Sidebar role={role} />
      <MobileDrawer role={role} />
      <Header
        fullName={profile?.full_name}
        email={user.email}
        role={role}
        unreadCount={unreadCount}
        isOwner={isOwner}
      />
      <AppShellClient>{children}</AppShellClient>
    </div>
  );
}
