import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { CertStatusBadge } from '@/components/certifications/cert-status-badge';
import { relativeTime } from '@/lib/time';
import { ChevronLeft } from 'lucide-react';

export default async function ReviewProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('role, organization_id')
    .eq('id', user.id)
    .single();

  if (profile?.role === 'owner' || profile?.role === 'reviewer') redirect('/dashboard');

  const [{ data: project }, { data: certs }] = await Promise.all([
    admin.from('projects').select('id, name, organization_id').eq('id', projectId).single(),
    admin.from('certifications')
      .select('id, status, updated_at, flows(name)')
      .eq('project_id', projectId)
      .order('updated_at', { ascending: false }),
  ]);

  if (!project || project.organization_id !== profile?.organization_id) notFound();

  return (
    <div>
      {/* Breadcrumb */}
      <Link
        href="/review"
        className="inline-flex items-center gap-1 text-[13px] mb-6 transition-colors hover:text-[var(--accent-text)]"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ChevronLeft size={15} /> Proyectos
      </Link>

      {/* Header */}
      <div className="mb-8">
        <p className="mono-label mb-1" style={{ color: 'var(--accent-text)' }}>Proyecto</p>
        <h1 className="text-[26px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          {project.name}
        </h1>
        <p className="text-[14px] mt-1" style={{ color: 'var(--text-secondary)' }}>
          {(certs ?? []).length} {(certs ?? []).length === 1 ? 'certificación' : 'certificaciones'} para revisar
        </p>
      </div>

      {/* Lista de certificaciones */}
      {(certs ?? []).length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-16 rounded-[12px] text-center"
          style={{ border: '1px dashed var(--border)' }}
        >
          <p className="text-[15px] font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
            Sin certificaciones
          </p>
          <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
            Este proyecto aún no tiene certificaciones.
          </p>
        </div>
      ) : (
        <div className="rounded-[10px] overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          {/* Header de tabla */}
          <div
            className="grid grid-cols-[1fr_auto_auto] gap-4 px-5 py-2.5"
            style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)' }}
          >
            {['Flujo / Certificación', 'Estado', 'Actualizado'].map((h) => (
              <span key={h} className="mono-label" style={{ color: 'var(--text-tertiary)' }}>{h}</span>
            ))}
          </div>

          {(certs ?? []).map((cert: any, i: number) => (
            <Link
              key={cert.id}
              href={`/review/${cert.id}`}
              className="grid grid-cols-[1fr_auto_auto] gap-4 items-center px-5 py-4 hover:bg-[var(--bg-subtle)] transition-colors"
              style={{
                borderBottom: i < (certs ?? []).length - 1 ? '1px solid var(--border)' : 'none',
              }}
            >
              <div className="min-w-0 flex items-center gap-3">
                <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ background: 'var(--accent-subtle)' }} />
                <p className="text-[14px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {(cert.flows as any)?.name ?? 'Flujo sin nombre'}
                </p>
              </div>
              <CertStatusBadge status={cert.status} />
              <span className="text-[13px] whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>
                {relativeTime(cert.updated_at)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
