'use client';

import { useState, useRef, useEffect } from 'react';
import { MoreVertical, Layers, Trash2, Edit2, Bell, ShieldCheck } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import type { Flow } from '@/types/flows';

interface FlowCardProps {
  flow: Flow;
  href: string;
  onDelete: (id: string) => void;
  onRename: (flow: Flow) => void;
  hasRecertRequest?: boolean;
}

export function FlowCard({ flow, href, onDelete, onRename, hasRecertRequest = false }: FlowCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOut(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    if (menuOpen) document.addEventListener('mousedown', handleOut);
    return () => document.removeEventListener('mousedown', handleOut);
  }, [menuOpen]);

  return (
    <div
      className="relative flex flex-col rounded-[12px] p-5 transition-colors"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', minHeight: 160 }}
    >
      {/* ⋮ menu — top right */}
      <div ref={menuRef} className="absolute top-3 right-3 z-10">
        <button
          onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v); }}
          className="w-7 h-7 flex items-center justify-center rounded-[5px] transition-colors hover:bg-[var(--bg-subtle)]"
          style={{ color: menuOpen ? 'var(--text-primary)' : 'var(--text-tertiary)' }}
          title="Más opciones"
        >
          <MoreVertical size={14} />
        </button>
        {menuOpen && (
          <div
            className="absolute right-0 top-8 z-20 w-44 rounded-[8px] py-1 shadow-lg"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
              style={{ color: 'var(--text-primary)' }}
              onClick={() => { setMenuOpen(false); onRename(flow); }}
            >
              <Edit2 size={13} /> Renombrar
            </button>
            <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
            <button
              className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]"
              style={{ color: 'var(--error)' }}
              onClick={() => { setMenuOpen(false); onDelete(flow.id); }}
            >
              <Trash2 size={13} /> Eliminar flujo
            </button>
          </div>
        )}
      </div>

      {/* Icon */}
      <div
        className="w-10 h-10 rounded-[10px] flex items-center justify-center mb-3 flex-shrink-0"
        style={{ background: 'var(--accent-subtle)' }}
      >
        <Layers size={18} style={{ color: 'var(--accent-text)' }} />
      </div>

      {/* Name + time */}
      <div className="flex-1 min-w-0 mb-3 pr-6">
        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
          <p className="text-[15px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
            {flow.name}
          </p>
          {hasRecertRequest && (
            <span
              className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0"
              style={{ background: 'var(--warning-bg, #fff7ed)', color: 'var(--warning, #f59e0b)' }}
            >
              <Bell size={9} /> Recertificación
            </span>
          )}
        </div>
        <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
          {relativeTime(flow.updated_at)}
        </p>
      </div>

      {/* Certificaciones button */}
      <a
        href={href}
        className="flex items-center justify-center gap-1.5 w-full py-2 rounded-[8px] text-[13px] font-medium transition-colors hover:opacity-90"
        style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <ShieldCheck size={13} /> Certificaciones
      </a>
    </div>
  );
}
