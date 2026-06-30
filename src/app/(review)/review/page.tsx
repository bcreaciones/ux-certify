import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ReviewWelcome } from '@/components/review/review-welcome';
import { ReviewProjectsClient } from '@/components/review/review-projects-client';

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const { welcome } = await searchParams;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, organization_id, full_name')
    .eq('id', user.id)
    .single();

  if (profile?.role === 'owner' || profile?.role === 'reviewer') redirect('/dashboard');

  // Proyectos activos de la organización
  const { data: projects } = await admin
    .from('projects')
    .select('id, name, updated_at')
    .eq('organization_id', profile?.organization_id)
    .neq('status', 'archived')
    .order('name', { ascending: true });

  // Certificaciones del org
  const { data: certs } = await admin
    .from('certifications')
    .select('id, project_id, updated_at')
    .order('updated_at', { ascending: false });

  // Contar certs por proyecto y obtener la fecha más reciente
  const certCountMap = new Map<string, number>();
  const certLatestMap = new Map<string, string>();
  for (const cert of (certs ?? [])) {
    certCountMap.set(cert.project_id, (certCountMap.get(cert.project_id) ?? 0) + 1);
    if (!certLatestMap.has(cert.project_id)) {
      certLatestMap.set(cert.project_id, cert.updated_at);
    }
  }

  // Solo proyectos con al menos una certificación
  const projectsWithCerts = (projects ?? [])
    .filter((p: any) => certCountMap.has(p.id))
    .map((p: any) => ({
      id: p.id,
      name: p.name,
      updated_at: certLatestMap.get(p.id) ?? p.updated_at,
      certCount: certCountMap.get(p.id) ?? 0,
    }));

  const firstName = profile?.full_name?.split(' ')[0] ?? '';

  return (
    <div>
      {welcome === '1' && <ReviewWelcome firstName={firstName} />}

      {/* Header */}
      <div className="mb-2">
        <p className="mono-label mb-1" style={{ color: 'var(--accent-text)' }}>
          Portal de revisión
        </p>
        <h1 className="text-[28px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {firstName ? `Hola, ${firstName} 👋` : 'Bienvenido'}
        </h1>
      </div>

      {/* Subtítulo con conteo */}
      <p className="text-[14px] mb-8" style={{ color: 'var(--text-secondary)' }}>
        {projectsWithCerts.length === 0
          ? 'Aún no tienes certificaciones asignadas.'
          : `Tienes ${projectsWithCerts.reduce((a, p) => a + p.certCount, 0)} ${projectsWithCerts.reduce((a, p) => a + p.certCount, 0) === 1 ? 'certificación' : 'certificaciones'} por revisar en ${projectsWithCerts.length} ${projectsWithCerts.length === 1 ? 'proyecto' : 'proyectos'}.`
        }
      </p>

      {/* Label de sección */}
      {projectsWithCerts.length > 0 && (
        <p className="mono-label mb-4" style={{ color: 'var(--text-tertiary)' }}>
          Proyectos
        </p>
      )}

      {projectsWithCerts.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-20 rounded-[12px] text-center"
          style={{ border: '1px dashed var(--border)' }}
        >
          <div className="w-12 h-12 rounded-[12px] flex items-center justify-center mb-4"
            style={{ background: 'var(--bg-subtle)' }}>
            <span className="text-[24px]">📋</span>
          </div>
          <p className="text-[16px] font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Sin proyectos asignados
          </p>
          <p className="text-[14px] max-w-xs" style={{ color: 'var(--text-secondary)' }}>
            Cuando el equipo suba certificaciones para revisar, aparecerán aquí.
          </p>
        </div>
      ) : (
        <ReviewProjectsClient projects={projectsWithCerts} />
      )}
    </div>
  );
}
