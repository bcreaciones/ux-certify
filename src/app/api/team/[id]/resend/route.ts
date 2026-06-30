import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: ownerProfile } = await admin.from('profiles').select('role').eq('id', user.id).single();
  if (ownerProfile?.role !== 'owner') return NextResponse.json({ error: 'No autorizado' }, { status: 403 });

  const { data: authUser, error } = await admin.auth.admin.getUserById(id);
  if (error || !authUser?.user?.email) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(authUser.user.email, {
    redirectTo: `${appUrl}/accept-invite`,
  });

  if (inviteError) return NextResponse.json({ error: inviteError.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
