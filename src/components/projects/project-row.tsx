'use client';

import { useState, useRef, useEffect } from 'react';
import { MoreHorizontal, Archive, Edit2, Trash2, RotateCcw } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import type { Project } from '@/types/projects';

interface ProjectRowProps {
  project: Project;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (project: Project) => void;
}

export function ProjectRow({ project, onArchive, onDelete, onEdit }: ProjectRowProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isArchived = project.status === 'archived';

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  return (
    <div
      className="flex items-center gap-4 px-3 py-3.5 rounded-[6px] cursor-pointer group transition-colors hover:bg-[var(--bg-subtle)]"
      style={{ opacity: isArchived ? 0.7 : 1 }}
      onClick={() => { window.location.href = `/certifications/projects/${project.id}`; }}
    >
      {/* Name */}
      <div className="flex-[3] min-w-0 flex items-center gap-2">
        <span
          className="text-[14px] font-medium truncate"
          style={{ color: 'var(--text-primary)' }}
        >
          {project.name}
        </span>
        {isArchived && (
          <span
            className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0"
            style={{ background: 'var(--neutral-bg)', color: 'var(--neutral)' }}
          >
            ARCHIVADO
          </span>
        )}
      </div>

      {/* Flows */}
      <div className="flex-1 hidden sm:block">
        <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          {project.flow_count} {project.flow_count === 1 ? 'flujo' : 'flujos'}
        </span>
      </div>

      {/* Updated */}
      <div className="flex-1">
        <span className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
          {relativeTime(project.updated_at)}
        </span>
      </div>

      {/* Menu */}
      <div className="relative flex-shrink-0" ref={menuRef}>
        <button
          className="w-7 h-7 flex items-center justify-center rounded-[6px] opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: 'var(--text-secondary)' }}
          onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
          aria-label="Opciones"
        >
          <MoreHorizontal size={16} />
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-8 z-20 w-44 rounded-[8px] py-1 shadow-lg"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left transition-colors hover:bg-[var(--bg-subtle)]"
              style={{ color: 'var(--text-primary)' }}
              onClick={() => { setMenuOpen(false); onEdit(project); }}
            >
              <Edit2 size={13} /> Editar proyecto
            </button>
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left transition-colors hover:bg-[var(--bg-subtle)]"
              style={{ color: 'var(--text-primary)' }}
              onClick={() => { setMenuOpen(false); onArchive(project.id); }}
            >
              {isArchived ? <><RotateCcw size={13} /> Restaurar</> : <><Archive size={13} /> Archivar</>}
            </button>
            <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left transition-colors hover:bg-[var(--error-bg)]"
              style={{ color: 'var(--error)' }}
              onClick={() => { setMenuOpen(false); onDelete(project.id); }}
            >
              <Trash2 size={13} /> Eliminar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProjectListHeader() {
  return (
    <div
      className="flex items-center gap-4 px-3 pb-2"
      style={{ borderBottom: '1px solid var(--border)' }}
    >
      <span className="flex-[3] mono-label" style={{ color: 'var(--text-tertiary)' }}>Nombre</span>
      <span className="flex-1 mono-label hidden sm:block" style={{ color: 'var(--text-tertiary)' }}>Flujos</span>
      <span className="flex-1 mono-label" style={{ color: 'var(--text-tertiary)' }}>Actualizado</span>
      <div className="w-7 flex-shrink-0" />
    </div>
  );
}
