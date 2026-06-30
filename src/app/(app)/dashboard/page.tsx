import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getGreeting } from '@/lib/time';
import { KpiCard } from '@/components/dashboard/kpi-card';
import { CertList } from '@/components/dashboard/cert-list';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { AttentionStrip } from '@/components/dashboard/attention-strip';
import type { KpiData, RecentCert, ActivityItem } from '@/types/dashboard';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('full_name, organization_id')
    .eq('id', user.id)
    .single();

  const firstName = profile?.full_name?.split(' ')[0] ?? 'equipo';
  const greeting = getGreeting();
  const orgId = profile?.organization_id ?? '';

  // All queries in parallel
  const [
    { data: recentCertsRaw },
    { count: activeProjectsCount },
    { count: openCertsCount },
    { count: inReviewCount },
    { data: allCertIdsRaw },
  ] = await Promise.all([
    admin
      .from('certifications')
      .select('id, status, updated_at, created_at, flow_id, project_id, created_by, flows(name), projects(name)')
      .eq('organization_id', orgId)
      .order('updated_at', { ascending: false })
      .limit(8),

    admin
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .eq('status', 'active'),

    admin
      .from('certifications')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .in('status', ['draft', 'in_review']),

    admin
      .from('certifications')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', orgId)
      .eq('status', 'in_review'),

    admin
      .from('certifications')
      .select('id')
      .eq('organization_id', orgId),
  ]);

  // Open fixes (need cert IDs first)
  const certIdList = (allCertIdsRaw ?? []).map((c: any) => c.id);
  const { count: openFixesCount } = certIdList.length > 0
    ? await admin
        .from('fixes')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'open')
        .in('certification_id', certIdList)
    : { count: 0 };

  // ── Activity feed: combine cert lifecycle + fix events (incl. dev actions) ──
  // Fetch fixes across all org certs. verified_at/verified_by may not exist
  // pre-migration, so try with audit columns and fall back without them.
  let fixActivityRows: any[] = [];
  if (certIdList.length > 0) {
    const withAudit = await admin
      .from('fixes')
      .select('id, title, status, created_at, author_id, verified_at, verified_by, certification_id')
      .in('certification_id', certIdList)
      .order('created_at', { ascending: false })
      .limit(40);
    if (!withAudit.error) {
      fixActivityRows = withAudit.data ?? [];
    } else {
      const noAudit = await admin
        .from('fixes')
        .select('id, title, status, created_at, author_id, certification_id')
        .in('certification_id', certIdList)
        .order('created_at', { ascending: false })
        .limit(40);
      fixActivityRows = noAudit.data ?? [];
    }
  }

  // Cert id → { flow, project } name lookup for ALL org certs (fix events may
  // reference certs outside the recent-8 window used by CertList)
  const { data: certNamesRaw } = certIdList.length > 0
    ? await admin
        .from('certifications')
        .select('id, flows(name), projects(name)')
        .in('id', certIdList)
    : { data: [] };
  const certNameMap = new Map<string, { flow: string; project: string }>(
    (certNamesRaw ?? []).map((c: any) => [c.id, {
      flow: (c.flows as any)?.name ?? 'un flujo',
      project: (c.projects as any)?.name ?? '',
    }])
  );

  // Gather every actor id we need names for
  const actorIds = [...new Set([
    ...(recentCertsRaw ?? []).map((c: any) => c.created_by),
    ...fixActivityRows.map((f) => f.author_id),
    ...fixActivityRows.map((f) => f.verified_by),
  ].filter(Boolean))];

  const { data: profilesRaw } = actorIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', actorIds)
    : { data: [] };
  const profileMap = new Map<string, string>((profilesRaw ?? []).map((p: any) => [p.id, p.full_name]));

  // Screen & fix counts for recent certs
  const recentCertIds = (recentCertsRaw ?? []).map((c: any) => c.id);
  const [{ data: screenRows }, { data: openFixRows }] = await Promise.all([
    recentCertIds.length > 0
      ? admin.from('cert_screens').select('certification_id').in('certification_id', recentCertIds)
      : { data: [] },
    recentCertIds.length > 0
      ? admin.from('fixes').select('certification_id').eq('status', 'open').in('certification_id', recentCertIds)
      : { data: [] },
  ]);

  const screenCountMap = new Map<string, number>();
  (screenRows ?? []).forEach((r: any) => screenCountMap.set(r.certification_id, (screenCountMap.get(r.certification_id) ?? 0) + 1));

  const fixCountMap = new Map<string, number>();
  (openFixRows ?? []).forEach((r: any) => fixCountMap.set(r.certification_id, (fixCountMap.get(r.certification_id) ?? 0) + 1));

  const recentCerts: RecentCert[] = (recentCertsRaw ?? []).map((c: any) => ({
    id: c.id,
    title: (c.flows as any)?.name ?? 'Sin nombre',
    project: (c.projects as any)?.name ?? '—',
    screens: screenCountMap.get(c.id) ?? 0,
    fixes: fixCountMap.get(c.id) ?? 0,
    status: c.status,
    updatedAt: c.updated_at,
  }));

  const hasRealData = recentCerts.length > 0;

  // KPIs from real data
  const kpis: KpiData[] = [
    {
      label: 'Proyectos activos',
      value: activeProjectsCount ?? 0,
      sub: 'con flujos activos',
      trend: 'flat',
    },
    {
      label: 'Certificaciones abiertas',
      value: openCertsCount ?? 0,
      sub: `${inReviewCount ?? 0} en revisión`,
      trend: 'flat',
    },
    {
      label: 'Fixes abiertos',
      value: openFixesCount ?? 0,
      sub: 'pendientes de resolver',
      trend: (openFixesCount ?? 0) > 0 ? 'up' : 'flat',
      trendGood: false,
    },
    {
      label: 'Certificados',
      value: certIdList.length,
      sub: 'certificaciones totales',
      trend: 'flat',
    },
  ];

  // Activity: build a combined timeline of cert + fix events, newest first
  const initialsOf = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : fullName.slice(0, 2).toUpperCase();
  };
  const normFixStatus = (s: string) => s === 'open' ? 'pending' : s === 'resolved' ? 'verified' : s;

  const events: ActivityItem[] = [];

  // Certification lifecycle events
  for (const c of (recentCertsRaw ?? [])) {
    const flowName: string = (c.flows as any)?.name ?? 'un flujo';
    const projectName: string = (c.projects as any)?.name ?? '';
    const ctx = `"${flowName}"${projectName ? ` en ${projectName}` : ''}`;

    // Creation event (always)
    const creator = profileMap.get(c.created_by) ?? 'Alguien';
    events.push({
      id: `cert-created-${c.id}`,
      actorName: creator,
      actorInitials: initialsOf(creator),
      action: `creó una certificación de ${ctx}`,
      type: 'cert_created',
      timestamp: c.created_at,
    });

    // Current-state event (reflects the latest update).
    // We lack a per-transition audit trail, so attribute by who most likely
    // triggered each transition: designer/owner (created_by) sends to dev and
    // certifies; the dev sends QA back to design (awaiting_recert).
    if (c.status !== 'draft') {
      const designer = profileMap.get(c.created_by) ?? 'Alguien';
      let actorName = designer;
      let action: string | null = null;
      let type: ActivityItem['type'] = 'cert_created';
      if (c.status === 'in_review') { action = `envió QA a Desarrollo en ${ctx}`; type = 'cert_sent_dev'; }
      else if (c.status === 'awaiting_recert') { actorName = 'Desarrollo'; action = `devolvió QA a Diseño para recertificar ${ctx}`; type = 'cert_sent_design'; }
      else if (c.status === 'certified' || c.status === 'shared') { action = `certificó y cerró ${ctx}`; type = 'cert_certified'; }
      if (action && c.updated_at !== c.created_at) {
        events.push({
          id: `cert-status-${c.id}`,
          actorName,
          actorInitials: initialsOf(actorName),
          action,
          type,
          timestamp: c.updated_at,
        });
      }
    }
  }

  // Fix events (added by designer, marked corrected by dev)
  for (const f of fixActivityRows) {
    const ctx = certNameMap.get(f.certification_id);
    const where = ctx ? ` en "${ctx.flow}"` : '';
    const fixTitle = f.title?.length > 40 ? f.title.slice(0, 40) + '…' : f.title;

    // Fix added
    const author = profileMap.get(f.author_id) ?? 'Alguien';
    events.push({
      id: `fix-added-${f.id}`,
      actorName: author,
      actorInitials: initialsOf(author),
      action: `agregó el fix "${fixTitle}"${where}`,
      type: 'fix_added',
      timestamp: f.created_at,
    });

    // Fix marked as corrected by dev
    const st = normFixStatus(f.status);
    if (f.verified_at && (st === 'verified' || st === 'confirmed')) {
      const dev = profileMap.get(f.verified_by) ?? 'Desarrollo';
      events.push({
        id: `fix-verified-${f.id}`,
        actorName: dev,
        actorInitials: initialsOf(dev),
        action: `marcó como corregido el fix "${fixTitle}"${where}`,
        type: 'fix_verified',
        timestamp: f.verified_at,
      });
    }
  }

  // Sort by timestamp desc and take the most recent
  const activity: ActivityItem[] = events
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 12);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 mb-6 lg:mb-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1
              className="text-[24px] lg:text-[28px] font-bold leading-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              {greeting}, {firstName}
            </h1>
            <p className="text-[14px] mt-1" style={{ color: 'var(--text-secondary)' }}>
              Aquí está el resumen de hoy
            </p>
          </div>
        </div>
      </div>

      {/* Attention strip */}
      <AttentionStrip items={[]} />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 mb-6 lg:mb-8">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.label} {...kpi} />
        ))}
      </div>

      {/* Demo banner */}
      {!hasRealData && (
        <div
          className="mb-4 px-4 py-2.5 rounded-[6px] text-[13px]"
          style={{ background: 'var(--info-bg)', color: 'var(--info-text)' }}
        >
          Aún no hay certificaciones. Los datos aparecerán cuando crees la primera.
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col lg:flex-row gap-6 lg:items-stretch">
        <div className="flex-[3] min-w-0">
          <div
            className="rounded-[8px] p-5 flex flex-col"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', height: 410 }}
          >
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <p className="mono-label" style={{ color: 'var(--text-secondary)' }}>
                Certificaciones recientes
              </p>
              <a
                href="/certifications"
                className="text-[13px] font-medium"
                style={{ color: 'var(--accent-text)' }}
              >
                Ver todas
              </a>
            </div>
            <div className="flex-1 overflow-y-auto -mr-2 pr-2">
              <CertList items={recentCerts} />
            </div>
          </div>
        </div>

        <div className="flex-[2] min-w-0">
          <div
            className="rounded-[8px] p-5 flex flex-col"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', height: 410 }}
          >
            <p className="mono-label mb-4 flex-shrink-0" style={{ color: 'var(--text-secondary)' }}>
              Actividad reciente
            </p>
            <div className="flex-1 overflow-y-auto -mr-2 pr-2">
              <ActivityFeed items={activity} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
