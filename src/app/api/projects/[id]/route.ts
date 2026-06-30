import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function getProjectAndUser(id: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'No autorizado', status: 401, admin: null, user: null, project: null };

  const admin = createAdminClient();

  const { data: project } = await admin
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (!project) return { error: 'Proyecto no encontrado', status: 404, admin, user, project: null };

  return { admin, user, project, error: null, status: 200 };
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { admin, user, project, error, status } = await getProjectAndUser(id);
  if (error || !user || !project) return NextResponse.json({ error }, { status });

  return NextResponse.json({ project });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { admin, user, project, error, status } = await getProjectAndUser(id);
  if (error || !user || !project || !admin) return NextResponse.json({ error }, { status });

  const body = await req.json();
  const updates: Record<string, string | null> = {};

  if (typeof body.name === 'string') {
    const name = body.name.trim();
    if (!name) return NextResponse.json({ error: 'El nombre no puede estar vacío' }, { status: 400 });
    updates.name = name;
  }
  if ('description' in body) {
    updates.description = body.description?.trim() || null;
  }

  const { data: updated, error: updateError } = await admin
    .from('projects')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  return NextResponse.json({ project: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { admin, user, project, error, status } = await getProjectAndUser(id);
  if (error || !user || !project || !admin) return NextResponse.json({ error }, { status });

  const { error: deleteError } = await admin
    .from('projects')
    .delete()
    .eq('id', id);

  if (deleteError) return NextResponse.json({ error: deleteError.message }, { status: 500 });

  return NextResponse.json({ success: true });
}
