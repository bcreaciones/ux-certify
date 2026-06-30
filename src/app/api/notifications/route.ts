import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('role, organization_id').eq('id', user.id).single();
  if (profile?.role !== 'owner') return NextResponse.json({ error: 'Solo el owner puede ver notificaciones' }, { status: 403 });

  const { data: notifications, error } = await admin
    .from('notifications')
    .select('*')
    .eq('to_user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Enrich with names
  const notifIds = (notifications ?? []);
  const fromUserIds = [...new Set(notifIds.map((n) => n.from_user_id).filter(Boolean))];
  const flowIds = [...new Set(notifIds.map((n) => n.flow_id).filter(Boolean))];
  const projectIds = [...new Set(notifIds.map((n) => n.project_id).filter(Boolean))];

  const [{ data: profileRows }, { data: flowRows }, { data: projectRows }] = await Promise.all([
    fromUserIds.length > 0 ? admin.from('profiles').select('id, full_name').in('id', fromUserIds) : { data: [] },
    flowIds.length > 0 ? admin.from('flows').select('id, name').in('id', flowIds) : { data: [] },
    projectIds.length > 0 ? admin.from('projects').select('id, name').in('id', projectIds) : { data: [] },
  ]);

  const profileMap = new Map((profileRows ?? []).map((p: any) => [p.id, p.full_name]));
  const flowMap = new Map((flowRows ?? []).map((f: any) => [f.id, f.name]));
  const projectMap = new Map((projectRows ?? []).map((p: any) => [p.id, p.name]));

  const enriched = (notifications ?? []).map((n) => ({
    ...n,
    from_user_name: profileMap.get(n.from_user_id) ?? 'Alguien',
    flow_name: flowMap.get(n.flow_id) ?? '—',
    project_name: projectMap.get(n.project_id) ?? '—',
  }));

  return NextResponse.json({ notifications: enriched });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { certificationId, flowId, projectId, message, target } = await req.json();

  if (!certificationId || !flowId || !projectId) {
    return NextResponse.json({ error: 'Faltan datos requeridos' }, { status: 400 });
  }

  const { data: profile } = await admin
    .from('profiles')
    .select('organization_id, role')
    .eq('id', user.id)
    .single();

  const orgId = profile?.organization_id ?? '';

  // ── Direction: design → developers (QA hand-off) ──────────────────────────
  if (target === 'devs') {
    // Notify all active collaborators (viewers) in the org
    const { data: devs } = await admin
      .from('profiles')
      .select('id')
      .eq('organization_id', orgId)
      .eq('role', 'viewer')
      .neq('status', 'deactivated');

    const recipients = (devs ?? []).map((d: any) => d.id).filter((id: string) => id !== user.id);
    if (recipients.length === 0) {
      return NextResponse.json({ notifications: [], sent: 0 }, { status: 201 });
    }

    const rows = recipients.map((toId: string) => ({
      organization_id: orgId,
      type: 'qa_to_dev',
      from_user_id: user.id,
      to_user_id: toId,
      certification_id: certificationId,
      flow_id: flowId,
      project_id: projectId,
      message: message ?? null,
    }));

    const { data: notifications, error } = await admin.from('notifications').insert(rows).select();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ notifications, sent: notifications?.length ?? 0 }, { status: 201 });
  }

  // ── Direction: developer → owner (recert request) ─────────────────────────
  const { data: ownerProfile } = await admin
    .from('profiles')
    .select('id')
    .eq('organization_id', orgId)
    .eq('role', 'owner')
    .single();

  if (!ownerProfile) {
    return NextResponse.json({ error: 'No se encontró el owner de la organización' }, { status: 404 });
  }

  const { data: notification, error } = await admin
    .from('notifications')
    .insert({
      organization_id: orgId,
      type: 'recert_request',
      from_user_id: user.id,
      to_user_id: ownerProfile.id,
      certification_id: certificationId,
      flow_id: flowId,
      project_id: projectId,
      message: message ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ notification }, { status: 201 });
}
