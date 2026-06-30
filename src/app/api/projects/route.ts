import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function enrichProjects(admin: ReturnType<typeof createAdminClient>, projects: any[]) {
  if (!projects.length) return projects.map((p) => ({
    ...p, flow_count: 0, cert_count: 0, open_fixes: 0, last_certified_at: null,
  }));

  const ids = projects.map((p) => p.id);

  // Flows per project
  const { data: flowRows } = await admin.from('flows').select('project_id').in('project_id', ids);

  // Certifications per project (for count + last certified)
  const { data: certRows } = await admin
    .from('certifications').select('id, project_id, certified_at').in('project_id', ids);

  const certIds = (certRows ?? []).map((c: any) => c.id);

  // Open fixes (pending/new/open legacy) grouped by cert_id
  const { data: fixRows } = certIds.length > 0
    ? await admin.from('fixes').select('certification_id, status').in('certification_id', certIds)
    : { data: [] };

  // Build maps
  const flowCount = new Map<string, number>();
  (flowRows ?? []).forEach((r: any) => flowCount.set(r.project_id, (flowCount.get(r.project_id) ?? 0) + 1));

  const certCount = new Map<string, number>();
  const lastCert = new Map<string, string>();
  const certIdToProject = new Map<string, string>();
  (certRows ?? []).forEach((r: any) => {
    certCount.set(r.project_id, (certCount.get(r.project_id) ?? 0) + 1);
    certIdToProject.set(r.id, r.project_id);
    if (r.certified_at) {
      const cur = lastCert.get(r.project_id);
      if (!cur || r.certified_at > cur) lastCert.set(r.project_id, r.certified_at);
    }
  });

  const openFixes = new Map<string, number>();
  (fixRows ?? []).forEach((r: any) => {
    const projId = certIdToProject.get(r.certification_id);
    if (!projId) return;
    const isOpen = r.status === 'pending' || r.status === 'new' || r.status === 'open';
    if (isOpen) openFixes.set(projId, (openFixes.get(projId) ?? 0) + 1);
  });

  return projects.map((p) => ({
    ...p,
    flow_count: flowCount.get(p.id) ?? 0,
    cert_count: certCount.get(p.id) ?? 0,
    open_fixes: openFixes.get(p.id) ?? 0,
    last_certified_at: lastCert.get(p.id) ?? null,
  }));
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('organization_id').eq('id', user.id).single();
  if (!profile?.organization_id) return NextResponse.json({ projects: [] });

  const { data: projects, error } = await admin
    .from('projects').select('*')
    .eq('organization_id', profile.organization_id)
    .order('updated_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const enriched = await enrichProjects(admin, projects ?? []);
  return NextResponse.json({ projects: enriched });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin.from('profiles').select('organization_id, role').eq('id', user.id).single();
  if (!profile?.organization_id) return NextResponse.json({ error: 'Perfil no encontrado' }, { status: 400 });

  const body = await req.json();
  const name = body.name?.trim();
  const description = body.description?.trim() || null;

  if (!name) return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 });
  if (name.length > 80) return NextResponse.json({ error: 'El nombre es muy largo (máx. 80 caracteres)' }, { status: 400 });

  const { data: existing } = await admin
    .from('projects').select('id')
    .eq('organization_id', profile.organization_id).eq('name', name).single();
  if (existing) return NextResponse.json({ error: 'Ya existe un proyecto con ese nombre' }, { status: 409 });

  const { data: project, error } = await admin
    .from('projects')
    .insert({ organization_id: profile.organization_id, owner_id: user.id, name, description })
    .select().single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    project: { ...project, flow_count: 0, cert_count: 0, open_fixes: 0, last_certified_at: null },
  }, { status: 201 });
}
