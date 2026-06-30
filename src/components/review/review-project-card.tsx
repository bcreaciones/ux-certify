'use client';

import { useState, useEffect } from 'react';
import { relativeTime } from '@/lib/time';

const COLOR_PALETTE = [
  '#6366F1', '#3B82F6', '#14B8A6', '#22C55E',
  '#F59E0B', '#F97316', '#EC4899', '#EF4444', '#A8A496',
];

function getStoredColor(id: string): string {
  if (typeof window === 'undefined') return COLOR_PALETTE[0];
  return localStorage.getItem(`proj-color-${id}`) ?? COLOR_PALETTE[0];
}

interface ReviewProjectCardProps {
  project: {
    id: string;
    name: string;
    updated_at: string;
    certCount: number;
  };
  onClick: () => void;
}

export function ReviewProjectCard({ project, onClick }: ReviewProjectCardProps) {
  const [color, setColor] = useState(COLOR_PALETTE[0]);

  useEffect(() => {
    setColor(getStoredColor(project.id));
  }, [project.id]);

  return (
    <div
      className="rounded-[10px] p-5 flex flex-col gap-3 cursor-pointer group transition-shadow"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.06)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
      onClick={onClick}
    >
      {/* Nombre del proyecto */}
      <h3 className="text-[17px] font-semibold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
        {project.name}
      </h3>

      {/* Bloque de color */}
      <div
        className="h-[72px] rounded-[6px] flex items-center justify-center"
        style={{ background: color }}
      >
        <span className="text-[13px] font-semibold" style={{ color: 'rgba(255,255,255,0.9)' }}>
          {project.certCount} {project.certCount === 1 ? 'certificación' : 'certificaciones'}
        </span>
      </div>

      {/* Meta */}
      <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
        {project.certCount} {project.certCount === 1 ? 'QA pendiente' : 'QAs para revisar'}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1" style={{ borderTop: '1px solid var(--border)' }}>
        <span className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
          Actualizado {relativeTime(project.updated_at)}
        </span>
      </div>
    </div>
  );
}
