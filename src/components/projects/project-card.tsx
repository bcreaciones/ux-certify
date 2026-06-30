'use client';

import { useState, useRef, useEffect } from 'react';
import { MoreHorizontal, Archive, Edit2, Trash2, RotateCcw, Palette } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import type { Project } from '@/types/projects';

const COLOR_PALETTE = [
  { id: 'purple', bg: '#6366F1', label: 'Púrpura' },
  { id: 'blue',   bg: '#3B82F6', label: 'Azul' },
  { id: 'teal',   bg: '#14B8A6', label: 'Verde agua' },
  { id: 'green',  bg: '#22C55E', label: 'Verde' },
  { id: 'yellow', bg: '#F59E0B', label: 'Amarillo' },
  { id: 'orange', bg: '#F97316', label: 'Naranja' },
  { id: 'pink',   bg: '#EC4899', label: 'Rosado' },
  { id: 'red',    bg: '#EF4444', label: 'Rojo' },
  { id: 'neutral',bg: '#A8A496', label: 'Neutro' },
];

function getStoredColor(id: string): string {
  if (typeof window === 'undefined') return COLOR_PALETTE[0].bg;
  return localStorage.getItem(`proj-color-${id}`) ?? COLOR_PALETTE[0].bg;
}

interface ProjectCardProps {
  project: Project;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (project: Project) => void;
}

export function ProjectCard({ project, onArchive, onDelete, onEdit }: ProjectCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [color, setColor] = useState(() => getStoredColor(project.id));
  const menuRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const isArchived = project.status === 'archived';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
    }
    if (menuOpen || pickerOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen, pickerOpen]);

  const handleColorChange = (bg: string) => {
    setColor(bg);
    localStorage.setItem(`proj-color-${project.id}`, bg);
    setPickerOpen(false);
  };

  return (
    <div
      className="rounded-[10px] p-5 flex flex-col gap-3 cursor-pointer group transition-shadow"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', opacity: isArchived ? 0.7 : 1 }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.06)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
      onClick={() => { window.location.href = `/certifications/projects/${project.id}`; }}
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight truncate" style={{ color: 'var(--text-primary)' }}>
            {project.name}
          </h3>
          {isArchived && (
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0" style={{ background: 'var(--neutral-bg)', color: 'var(--neutral)' }}>
              ARCHIVADO
            </span>
          )}
        </div>
        <div className="relative flex-shrink-0" ref={menuRef}>
          <button
            className="w-7 h-7 flex items-center justify-center rounded-[6px] opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ color: 'var(--text-secondary)' }}
            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            aria-label="Opciones del proyecto"
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-8 z-20 w-44 rounded-[8px] py-1 shadow-lg" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
              <button className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-primary)' }} onClick={() => { setMenuOpen(false); onEdit(project); }}>
                <Edit2 size={13} /> Editar proyecto
              </button>
              <button className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-primary)' }} onClick={() => { setMenuOpen(false); onArchive(project.id); }}>
                {isArchived ? <><RotateCcw size={13} /> Restaurar</> : <><Archive size={13} /> Archivar</>}
              </button>
              <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
              <button className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]" style={{ color: 'var(--error)' }} onClick={() => { setMenuOpen(false); onDelete(project.id); }}>
                <Trash2 size={13} /> Eliminar proyecto
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      {project.description && (
        <p className="text-[13px] leading-snug line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
          {project.description}
        </p>
      )}

      {/* Color block */}
      <div className="relative" ref={pickerRef}>
        <div
          className="h-[72px] rounded-[6px] flex items-center justify-center transition-opacity"
          style={{ background: color }}
        >
          <span className="text-[13px] font-semibold" style={{ color: 'rgba(255,255,255,0.9)' }}>
            {project.flow_count} {project.flow_count === 1 ? 'flujo' : 'flujos'}
          </span>
        </div>
        {/* Color picker trigger */}
        <button
          className="absolute bottom-2 right-2 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: 'rgba(0,0,0,0.25)' }}
          onClick={(e) => { e.stopPropagation(); setPickerOpen(!pickerOpen); }}
          title="Cambiar color"
        >
          <Palette size={12} style={{ color: '#fff' }} />
        </button>
        {/* Color swatches */}
        {pickerOpen && (
          <div
            className="absolute bottom-10 right-0 z-30 flex gap-1.5 p-2 rounded-[8px] shadow-lg"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            {COLOR_PALETTE.map((c) => (
              <button
                key={c.id}
                title={c.label}
                onClick={() => handleColorChange(c.bg)}
                className="w-5 h-5 rounded-full transition-transform hover:scale-110 flex-shrink-0"
                style={{
                  background: c.bg,
                  outline: color === c.bg ? `2px solid ${c.bg}` : 'none',
                  outlineOffset: '2px',
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Meta */}
      <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
        {project.flow_count} {project.flow_count === 1 ? 'flujo' : 'flujos'} · {project.cert_count} {project.cert_count === 1 ? 'certificación' : 'certificaciones'}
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

export function ProjectCardSkeleton() {
  return (
    <div className="rounded-[10px] p-5 flex flex-col gap-3" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
      <div className="h-5 w-40 skeleton rounded-[4px]" />
      <div className="h-[72px] rounded-[6px] skeleton" />
      <div className="h-3 w-28 skeleton rounded-[4px]" />
      <div className="h-px" style={{ background: 'var(--border)' }} />
      <div className="h-3 w-24 skeleton rounded-[4px]" />
    </div>
  );
}
