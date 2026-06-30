import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ReportsClient } from '@/components/reports/reports-client';
import type { ReportCert, ReportFix } from '@/components/reports/reports-client';

// Normalise legacy fix status values stored before the schema migration
function normStatus(s: string) {
  if (s === 'open')     return 'pending';
  if (s === 'resolved') return 'verified';
  return s;
}

export default async function ReportesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('organization_id, role')
    .eq('id', user.id)
    .single();

  if (!profile || profile.role !== 'owner') redirect('/dashboard');

  const orgId: string = profile.organization_id;

  // ── 1. Certifications (scoped to org) with project + flow names ────────────
  const { data: certsRaw } = await admin
    .from('certifications')
    .select('id, status, created_at, project_id, flow_id, projects(name), flows(name)')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  const certs = certsRaw ?? [];
  const certIds = certs.map((c: any) => c.id as string);

  if (certIds.length === 0) {
    return <ReportsClient initialCerts={[]} initialFixes={[]} />;
  }

  // ── 2. Fixes + screens (scoped to org's cert IDs) ─────────────────────────
  const [{ data: fixesRaw }, { data: screensRaw }] = await Promise.all([
    admin
      .from('fixes')
      .select('id, certification_id, cert_screen_id, title, description, severity, status, created_at')
      .in('certification_id', certIds)
      .order('created_at', { ascending: false }),

    admin
      .from('cert_screens')
      .select('id, name')
      .in('certification_id', certIds),
  ]);

  const fixes = fixesRaw ?? [];
  const screens = screensRaw ?? [];

  // ── 3. Lookups ─────────────────────────────────────────────────────────────
  const screenById = new Map<string, string>(screens.map((s: any) => [s.id, s.name]));

  // cert_id → { project_id, project_name, flow_id, flow_name, created_at, status }
  const certMeta = new Map(
    certs.map((c: any) => [c.id, {
      project_id:   c.project_id as string,
      project_name: (c.projects as any)?.name ?? 'Proyecto',
      flow_id:      c.flow_id as string,
      flow_name:    (c.flows as any)?.name ?? 'Flujo',
      created_at:   c.created_at as string,
      status:       c.status as string,
    }])
  );

  // ── 4. Fix counts per cert ─────────────────────────────────────────────────
  type FixCount = { total: number; pending: number; verified: number; confirmed: number; rejected: number };
  const fixCountByCert = new Map<string, FixCount>();

  for (const f of fixes) {
    const s = normStatus((f as any).status);
    const existing = fixCountByCert.get((f as any).certification_id);
    if (!existing) {
      fixCountByCert.set((f as any).certification_id, {
        total: 1,
        pending:   s === 'pending' || s === 'new' ? 1 : 0,
        verified:  s === 'verified'  ? 1 : 0,
        confirmed: s === 'confirmed' ? 1 : 0,
        rejected:  s === 'rejected'  ? 1 : 0,
      });
    } else {
      existing.total++;
      if (s === 'pending' || s === 'new') existing.pending++;
      if (s === 'verified')  existing.verified++;
      if (s === 'confirmed') existing.confirmed++;
      if (s === 'rejected')  existing.rejected++;
    }
  }

  // ── 5. Build report rows ───────────────────────────────────────────────────
  const reportCerts: ReportCert[] = certs.map((c: any) => {
    const counts = fixCountByCert.get(c.id) ?? { total: 0, pending: 0, verified: 0, confirmed: 0, rejected: 0 };
    const meta = certMeta.get(c.id)!;
    return {
      cert_id:         c.id,
      cert_created_at: c.created_at,
      cert_status:     c.status,
      project_id:      meta.project_id,
      project_name:    meta.project_name,
      flow_id:         meta.flow_id,
      flow_name:       meta.flow_name,
      total_fixes:     counts.total,
      pending_fixes:   counts.pending,
      verified_fixes:  counts.verified,
      confirmed_fixes: counts.confirmed,
      rejected_fixes:  counts.rejected,
    };
  });

  const reportFixes: ReportFix[] = fixes.flatMap((f: any) => {
    const meta = certMeta.get(f.certification_id);
    if (!meta) return [];
    return [{
      fix_id:          f.id,
      fix_title:       f.title,
      fix_description: f.description ?? null,
      fix_severity:    f.severity,
      fix_status:      normStatus(f.status),
      fix_created_at:  f.created_at,
      project_name:    meta.project_name,
      flow_name:       meta.flow_name,
      screen_name:     f.cert_screen_id ? (screenById.get(f.cert_screen_id) ?? null) : null,
    }];
  });

  return (
    <ReportsClient
      initialCerts={reportCerts}
      initialFixes={reportFixes}
    />
  );
}
