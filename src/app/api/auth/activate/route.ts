import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const admin = createAdminClient();

  // Mark profile active and return role for redirect decision
  const { data: profile } = await admin
    .from('profiles')
    .update({ status: 'active' })
    .eq('id', user.id)
    .select('role, full_name')
    .single();

  return NextResponse.json({
    role: profile?.role ?? 'viewer',
    fullName: profile?.full_name ?? '',
  });
}
