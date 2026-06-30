import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProjectsClient } from '@/components/projects/projects-client';
import type { Project } from '@/types/projects';

export default async function CertificacionesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('organization_id')
    .eq('id', user.id)
    .single();

  const { data: projects } = await admin
    .from('projects')
    .select('*')
    .eq('organization_id', profile?.organization_id ?? '')
    .order('updated_at', { ascending: false });

  // Compute real flow counts (the stored column may be stale)
  const projectIds = (projects ?? []).map((p: any) => p.id);
  const { data: flowRows } = projectIds.length > 0
    ? await admin.from('flows').select('project_id').in('project_id', projectIds)
    : { data: [] };

  const flowCountMap = new Map<string, number>();
  (flowRows ?? []).forEach((f: any) => {
    flowCountMap.set(f.project_id, (flowCountMap.get(f.project_id) ?? 0) + 1);
  });

  const projectsWithCounts = (projects ?? []).map((p: any) => ({
    ...p,
    flow_count: flowCountMap.get(p.id) ?? 0,
  }));

  return <ProjectsClient initialProjects={projectsWithCounts as Project[]} />;
}
