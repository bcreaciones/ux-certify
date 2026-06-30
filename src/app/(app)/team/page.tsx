import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { TeamClient } from '@/components/team/team-client';

export interface TeamMember {
  id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'reviewer' | 'viewer';
  status: 'active' | 'invited' | 'deactivated';
  created_at: string;
}

export default async function TeamPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('role, organization_id').eq('id', user.id).single();
  if (profile?.role !== 'owner') redirect('/dashboard');

  const orgId = profile.organization_id;

  // Get all profiles in the org
  const { data: profiles } = await admin
    .from('profiles')
    .select('id, full_name, role, status, created_at')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: true });

  // Get emails from auth.users
  const { data: { users: authUsers } } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const emailMap = new Map(authUsers.map((u) => [u.id, u.email ?? '']));

  const members: TeamMember[] = (profiles ?? []).map((p: any) => ({
    id: p.id,
    email: emailMap.get(p.id) ?? '',
    full_name: p.full_name,
    role: p.role,
    status: p.status,
    created_at: p.created_at,
  }));

  return <TeamClient members={members} currentUserId={user.id} />;
}
