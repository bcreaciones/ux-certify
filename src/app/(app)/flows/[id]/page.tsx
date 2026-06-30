import { redirect, notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export default async function FlowRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: flow } = await admin.from('flows').select('project_id').eq('id', id).single();
  if (!flow) notFound();

  redirect(`/certifications/projects/${flow.project_id}/flows/${id}`);
}
