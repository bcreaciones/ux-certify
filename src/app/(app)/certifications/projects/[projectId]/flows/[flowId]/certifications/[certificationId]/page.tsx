import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { CertDetailClient } from '@/components/certifications/cert-detail-client';
import type { Certification, CertScreen, Fix } from '@/types/certifications';

export default async function CertDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; flowId: string; certificationId: string }>;
}) {
  const { projectId, flowId, certificationId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const [{ data: cert }, { data: screens }, { data: fixes }, { data: profile }] = await Promise.all([
    admin.from('certifications').select('*').eq('id', certificationId).single(),
    admin.from('cert_screens').select('*').eq('certification_id', certificationId).order('"order"', { ascending: true }),
    admin.from('fixes').select('*').eq('certification_id', certificationId).order('pin_number', { ascending: true }),
    admin.from('profiles').select('role').eq('id', user.id).single(),
  ]);

  if (!cert) notFound();

  const [{ data: flow }, { data: project }] = await Promise.all([
    admin.from('flows').select('name').eq('id', flowId).single(),
    admin.from('projects').select('name').eq('id', projectId).single(),
  ]);

  const flowBasePath = `/certifications/projects/${projectId}/flows/${flowId}`;
  const isOwner = profile?.role === 'owner';

  return (
    <CertDetailClient
      certification={cert as Certification}
      initialScreens={(screens ?? []) as CertScreen[]}
      initialFixes={(fixes ?? []) as Fix[]}
      flowName={flow?.name ?? 'Flujo'}
      projectId={projectId}
      projectName={project?.name ?? 'Proyecto'}
      flowBasePath={flowBasePath}
      isOwner={isOwner}
    />
  );
}
