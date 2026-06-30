import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, organization_id')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'owner') {
    return NextResponse.json({ error: 'Solo el owner puede editar la organización' }, { status: 403 });
  }

  const body = await req.json();
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!name) return NextResponse.json({ error: 'El nombre no puede estar vacío' }, { status: 400 });
  if (name.length > 80) return NextResponse.json({ error: 'El nombre es demasiado largo' }, { status: 400 });

  const { data, error } = await admin
    .from('organizations')
    .update({ name })
    .eq('id', profile.organization_id)
    .select('id, name, plan')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ organization: data });
}
