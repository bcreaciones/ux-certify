import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { flowId } = await req.json();
  if (!flowId) return NextResponse.json({ error: 'flowId requerido' }, { status: 400 });

  // Check if a certification already exists for this flow today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const { data: existing } = await admin
    .from('certifications')
    .select('*')
    .eq('flow_id', flowId)
    .gte('created_at', todayStart.toISOString())
    .lte('created_at', todayEnd.toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ certification: existing, existed: true }, { status: 200 });
  }

  const { data: flow } = await admin
    .from('flows')
    .select('project_id, organization_id')
    .eq('id', flowId)
    .single();

  if (!flow) return NextResponse.json({ error: 'Flujo no encontrado' }, { status: 404 });

  // Auto-increment version
  const { count } = await admin
    .from('certifications')
    .select('*', { count: 'exact', head: true })
    .eq('flow_id', flowId);

  const version = `v${(count ?? 0) + 1}.0`;

  const { data: cert, error } = await admin
    .from('certifications')
    .insert({
      flow_id: flowId,
      project_id: flow.project_id,
      organization_id: flow.organization_id,
      version,
      created_by: user.id,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ certification: cert, existed: false }, { status: 201 });
}
