import { FileText, Monitor, Wrench } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { relativeTime } from '@/lib/time';
import type { RecentCert, CertStatus } from '@/types/dashboard';

const STATUS_LABEL: Record<CertStatus, string> = {
  draft: 'En curso',
  in_review: 'En revisión',
  awaiting_recert: 'Recertificación',
  certified: 'Certificado',
  shared: 'Compartido',
};

const STATUS_COLOR: Record<CertStatus, { bg: string; text: string }> = {
  draft: { bg: 'var(--neutral-bg)', text: 'var(--neutral)' },
  in_review: { bg: 'var(--warning-bg)', text: 'var(--warning)' },
  awaiting_recert: { bg: 'var(--accent-subtle)', text: 'var(--accent-text)' },
  certified: { bg: 'var(--success-bg)', text: 'var(--success)' },
  shared: { bg: 'var(--info-bg)', text: 'var(--info-text)' },
};

function StatusBadge({ status }: { status: CertStatus }) {
  const { bg, text } = STATUS_COLOR[status];
  return (
    <span
      className="mono-label px-2 py-0.5 rounded-[4px] whitespace-nowrap"
      style={{ background: bg, color: text }}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function CertList({ items }: { items: RecentCert[] }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <FileText size={32} style={{ color: 'var(--text-tertiary)' }} />
        <p className="text-[14px]" style={{ color: 'var(--text-tertiary)' }}>
          No hay certificaciones recientes
        </p>
        <a
          href="/certifications"
          className="text-[14px] font-medium"
          style={{ color: 'var(--accent-text)' }}
        >
          Crear la primera
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {items.map((cert, i) => (
        <a
          key={cert.id}
          href={`/certifications/${cert.id}`}
          className="flex items-center gap-3 py-3 px-1 group hover:bg-[var(--bg-subtle)] rounded-[6px] transition-colors"
          style={{ borderTop: i > 0 ? '1px solid var(--border)' : undefined }}
        >
          <div className="flex-1 min-w-0">
            <p
              className="text-[14px] font-medium truncate group-hover:text-[var(--accent-text)] transition-colors"
              style={{ color: 'var(--text-primary)' }}
            >
              {cert.title}
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {cert.project}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <div
              className="hidden sm:flex items-center gap-1"
              style={{ color: 'var(--text-tertiary)' }}
              title="Pantallas"
            >
              <Monitor size={12} />
              <span className="text-[12px]">{cert.screens}</span>
            </div>
            <div
              className="hidden sm:flex items-center gap-1"
              style={{ color: cert.fixes > 0 ? 'var(--warning)' : 'var(--text-tertiary)' }}
              title="Fixes"
            >
              <Wrench size={12} />
              <span className="text-[12px]">{cert.fixes}</span>
            </div>
            <StatusBadge status={cert.status} />
            <span className="text-[12px] hidden md:block" style={{ color: 'var(--text-tertiary)' }}>
              {relativeTime(cert.updatedAt)}
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}

export function CertListSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <div className="flex-1 flex flex-col gap-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-28" />
          </div>
          <Skeleton className="h-5 w-20" />
        </div>
      ))}
    </div>
  );
}
