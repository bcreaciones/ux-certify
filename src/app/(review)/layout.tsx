import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ReviewShell } from '@/components/review/review-shell';

export default async function ReviewLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .single();

  // Owners and reviewers belong in the main app
  if (profile?.role === 'owner' || profile?.role === 'reviewer') redirect('/dashboard');

  return (
    <ReviewShell fullName={profile?.full_name} email={user.email}>
      {children}
    </ReviewShell>
  );
}
