import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { FlowDetailClient } from '@/components/flows/flow-detail-client';
import type { Flow } from '@/types/flows';
import type { Certification } from '@/types/certifications';

export default async function FlowDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; flowId: string }>;
}) {
  const { projectId, flowId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const [{ data: flow }, { data: certs }, { data: project }] = await Promise.all([
    admin.from('flows').select('*').eq('id', flowId).single(),
    admin.from('certifications').select('*').eq('flow_id', flowId).order('created_at', { ascending: false }),
    admin.from('projects').select('name').eq('id', projectId).single(),
  ]);

  if (!flow) notFound();

  // Pending recert requests for certs in this flow
  const { data: recertNotifs } = await admin
    .from('notifications')
    .select('certification_id')
    .eq('flow_id', flowId)
    .eq('type', 'recert_request')
    .eq('read', false);

  const recertCertIds = [...new Set((recertNotifs ?? []).map((n: any) => n.certification_id).filter(Boolean))];

  const projectBasePath = `/certifications/projects/${projectId}`;
  const flowBasePath = `${projectBasePath}/flows/${flowId}`;

  return (
    <FlowDetailClient
      flow={flow as Flow}
      initialCertifications={(certs ?? []) as Certification[]}
      projectName={project?.name ?? 'Proyecto'}
      projectBasePath={projectBasePath}
      flowBasePath={flowBasePath}
      recertCertIds={recertCertIds}
    />
  );
}
