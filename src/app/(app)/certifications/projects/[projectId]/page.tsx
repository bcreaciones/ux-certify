import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ProjectDetailClient } from '@/components/projects/project-detail-client';
import type { Project } from '@/types/projects';
import type { Flow } from '@/types/flows';
export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const [{ data: project }, { data: profile }, { data: flows }] = await Promise.all([
    admin.from('projects').select('*').eq('id', projectId).single(),
    admin.from('profiles').select('role').eq('id', user.id).single(),
    admin.from('flows').select('*').eq('project_id', projectId).order('created_at', { ascending: true }),
  ]);

  if (!project) notFound();

  // Pending recert requests for this project (unread notifications)
  const { data: recertNotifs } = await admin
    .from('notifications')
    .select('flow_id')
    .eq('project_id', projectId)
    .eq('type', 'recert_request')
    .eq('read', false);

  const recertFlowIds = [...new Set((recertNotifs ?? []).map((n: any) => n.flow_id).filter(Boolean))];

  const projectBasePath = `/certifications/projects/${projectId}`;

  return (
    <ProjectDetailClient
      project={project as Project}
      isOwner={profile?.role === 'owner'}
      initialFlows={(flows ?? []) as Flow[]}
      projectBasePath={projectBasePath}
      recertFlowIds={recertFlowIds}
    />
  );
}
