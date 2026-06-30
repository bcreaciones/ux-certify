import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const body = await req.json();
  const name = body.name?.trim();
  if (!name) return NextResponse.json({ error: 'Nombre requerido' }, { status: 400 });

  const { data: screen, error } = await admin
    .from('screens')
    .update({ name })
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ screen });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();

  // Get screen to delete its storage file too
  const { data: screen } = await admin.from('screens').select('image_path').eq('id', id).single();

  const { error } = await admin.from('screens').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (screen?.image_path) {
    await admin.storage.from('screens').remove([screen.image_path]);
  }

  return NextResponse.json({ success: true });
}
