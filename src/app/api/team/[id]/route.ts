import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function requireOwner() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autorizado', status: 401 };
  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('role, organization_id').eq('id', user.id).single();
  if (profile?.role !== 'owner') return { error: 'Solo el owner puede gestionar el equipo', status: 403 };
  return { user, admin, orgId: profile.organization_id };
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await requireOwner();
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  const { admin, orgId } = result;

  const body = await req.json();
  const update: Record<string, string> = {};
  if (body.role) update.role = body.role;
  if (body.status) update.status = body.status;

  if (!Object.keys(update).length) return NextResponse.json({ error: 'Nada que actualizar' }, { status: 400 });

  const { data, error } = await admin
    .from('profiles')
    .update(update)
    .eq('id', id)
    .eq('organization_id', orgId)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ profile: data });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const result = await requireOwner();
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.status });
  const { user, admin, orgId } = result;

  if (id === user.id) return NextResponse.json({ error: 'No puedes eliminarte a ti mismo' }, { status: 400 });

  // Remove profile from org (set org to null rather than delete to preserve history)
  const { error } = await admin
    .from('profiles')
    .update({ organization_id: null, status: 'deactivated' })
    .eq('id', id)
    .eq('organization_id', orgId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
