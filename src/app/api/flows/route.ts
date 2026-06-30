import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const body = await req.json();
  const { projectId, name } = body;

  if (!projectId || !name?.trim()) {
    return NextResponse.json({ error: 'projectId y name son requeridos' }, { status: 400 });
  }

  const { data: project } = await admin
    .from('projects')
    .select('organization_id')
    .eq('id', projectId)
    .single();

  if (!project) return NextResponse.json({ error: 'Proyecto no encontrado' }, { status: 404 });

  const { data: flow, error } = await admin
    .from('flows')
    .insert({
      project_id: projectId,
      organization_id: project.organization_id,
      name: name.trim(),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ flow }, { status: 201 });
}
