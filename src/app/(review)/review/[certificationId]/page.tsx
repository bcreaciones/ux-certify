import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { CertDetailClient } from '@/components/certifications/cert-detail-client';
import type { Certification, CertScreen, Fix } from '@/types/certifications';

export default async function ReviewCertPage({
  params,
}: {
  params: Promise<{ certificationId: string }>;
}) {
  const { certificationId } = await params;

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
  if (profile?.role === 'owner') redirect(`/certifications/projects/${cert.project_id}/flows/${cert.flow_id}/certifications/${certificationId}`);

  const [{ data: flow }, { data: project }] = await Promise.all([
    admin.from('flows').select('name').eq('id', cert.flow_id).single(),
    admin.from('projects').select('name').eq('id', cert.project_id).single(),
  ]);

  return (
    // Negative margins cancel the parent main's px-4 sm:px-6 py-8 padding
    // so CertDetailClient occupies the full viewport width below the 56px header
    <div className="-mx-4 sm:-mx-6 -my-8">
      <CertDetailClient
        certification={cert as Certification}
        initialScreens={(screens ?? []) as CertScreen[]}
        initialFixes={(fixes ?? []) as Fix[]}
        flowName={flow?.name ?? 'Flujo'}
        projectId={cert.project_id}
        projectName={project?.name ?? 'Proyecto'}
        flowBasePath="/review"
        isOwner={false}
        headerHeight={56}
      />
    </div>
  );
}
