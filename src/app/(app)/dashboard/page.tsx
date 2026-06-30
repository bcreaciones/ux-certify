import { Plus, FolderPlus } from 'lucide-react';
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

  // Fetch creator profiles for activity names
  const creatorIds = [...new Set((recentCertsRaw ?? []).map((c: any) => c.created_by).filter(Boolean))];
  const { data: profilesRaw } = creatorIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', creatorIds)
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

  // Activity: generate from recent certs with real creator names
  const activity: ActivityItem[] = (recentCertsRaw ?? []).slice(0, 5).map((c: any) => {
    const fullName: string = profileMap.get(c.created_by) ?? 'Alguien';
    const parts = fullName.trim().split(' ');
    const initials = parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : fullName.slice(0, 2).toUpperCase();
    const flowName: string = (c.flows as any)?.name ?? 'un flujo';
    const projectName: string = (c.projects as any)?.name ?? '';
    const action = c.status === 'certified'
      ? `certificó "${flowName}"${projectName ? ` en ${projectName}` : ''}`
      : `creó una certificación de "${flowName}"${projectName ? ` en ${projectName}` : ''}`;
    return {
      id: c.id,
      actorName: fullName,
      actorInitials: initials,
      action,
      type: c.status === 'certified' ? 'cert_certified' : 'cert_created',
      timestamp: c.updated_at,
    };
  });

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
          <div className="hidden sm:flex items-center gap-2 flex-shrink-0">
            <a
              href="/certifications"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] text-[14px] font-medium whitespace-nowrap"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              <FolderPlus size={15} />
              Ver proyectos
            </a>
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
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-[3] min-w-0">
          <div
            className="rounded-[8px] p-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center justify-between mb-4">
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
            <CertList items={recentCerts} />
          </div>
        </div>

        <div className="flex-[2] min-w-0">
          <div
            className="rounded-[8px] p-5"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
          >
            <p className="mono-label mb-4" style={{ color: 'var(--text-secondary)' }}>
              Actividad reciente
            </p>
            <ActivityFeed items={activity} />
          </div>
        </div>
      </div>
    </div>
  );
}
