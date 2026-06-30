import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { SettingsClient } from '@/components/settings/settings-client';

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('id, full_name, role, status, organization_id, created_at')
    .eq('id', user.id)
    .single();

  if (!profile) redirect('/login');

  const [{ data: org }, { count: memberCount }] = await Promise.all([
    admin
      .from('organizations')
      .select('id, name, plan, created_at')
      .eq('id', profile.organization_id)
      .single(),
    admin
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', profile.organization_id)
      .neq('status', 'deactivated'),
  ]);

  return (
    <SettingsClient
      profile={{
        id: profile.id,
        fullName: profile.full_name,
        email: user.email ?? '',
        role: profile.role,
        memberSince: profile.created_at,
      }}
      organization={org ? {
        id: org.id,
        name: org.name,
        plan: org.plan,
        createdAt: org.created_at,
        memberCount: memberCount ?? 1,
      } : null}
    />
  );
}
