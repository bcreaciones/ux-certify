import { redirect, notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export default async function CertRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: cert } = await admin
    .from('certifications')
    .select('flow_id, project_id')
    .eq('id', id)
    .single();

  if (!cert) notFound();

  redirect(
    `/certifications/projects/${cert.project_id}/flows/${cert.flow_id}/certifications/${id}`
  );
}
