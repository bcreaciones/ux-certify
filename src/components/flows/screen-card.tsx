'use client';

import { useState, useRef } from 'react';
import { MoreHorizontal, Edit2, Trash2, AlertCircle, Loader2 } from 'lucide-react';
import type { Screen } from '@/types/flows';

interface ScreenCardProps {
  screen: Screen;
  onRename: (screen: Screen) => void;
  onDelete: (screen: Screen) => void;
}

interface OptimisticCardProps {
  previewUrl: string;
  name: string;
  state: 'uploading' | 'error';
  onRetry?: () => void;
  onRemove?: () => void;
}

export function ScreenCard({ screen, onRename, onDelete }: ScreenCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  return (
    <div
      className="group relative rounded-[8px] overflow-hidden"
      style={{ border: '1px solid var(--border)' }}
    >
      {/* Thumbnail */}
      <div
        className="relative w-full bg-[var(--bg-inset)]"
        style={{ paddingBottom: '62.5%' }} // 16:10
      >
        {screen.image_url ? (
          <img
            src={screen.image_url}
            alt={screen.name}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="mono-label" style={{ color: 'var(--text-tertiary)' }}>Sin imagen</span>
          </div>
        )}

        {/* Fixes badge */}
        {screen.open_fixes > 0 && (
          <span
            className="absolute top-2 right-2 text-[11px] font-semibold px-1.5 py-0.5 rounded-full"
            style={{ background: 'var(--warning)', color: '#fff' }}
          >
            {screen.open_fixes}
          </span>
        )}

        {/* Hover overlay */}
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.35)' }}
        >
          <div className="relative" ref={menuRef as React.RefObject<HTMLDivElement>}>
            <button
              className="w-8 h-8 flex items-center justify-center rounded-[6px]"
              style={{ background: 'rgba(255,255,255,0.9)', color: 'var(--text-primary)' }}
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
            >
              <MoreHorizontal size={15} />
            </button>
            {menuOpen && (
              <div
                className="absolute left-0 top-9 z-30 w-36 rounded-[8px] py-1 shadow-lg"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
              >
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
                  style={{ color: 'var(--text-primary)' }}
                  onClick={() => { setMenuOpen(false); onRename(screen); }}
                >
                  <Edit2 size={13} /> Renombrar
                </button>
                <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
                <button
                  className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]"
                  style={{ color: 'var(--error)' }}
                  onClick={() => { setMenuOpen(false); onDelete(screen); }}
                >
                  <Trash2 size={13} /> Eliminar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Name */}
      <div className="px-2.5 py-2" style={{ background: 'var(--bg-surface)' }}>
        <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
          {screen.name}
        </p>
      </div>
    </div>
  );
}

export function OptimisticScreenCard({ previewUrl, name, state, onRetry, onRemove }: OptimisticCardProps) {
  return (
    <div
      className="relative rounded-[8px] overflow-hidden"
      style={{ border: `1px solid ${state === 'error' ? 'var(--error)' : 'var(--border)'}` }}
    >
      <div className="relative w-full" style={{ paddingBottom: '62.5%' }}>
        <img
          src={previewUrl}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Overlay */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center gap-1"
          style={{ background: state === 'error' ? 'rgba(224,98,90,0.7)' : 'rgba(0,0,0,0.4)' }}
        >
          {state === 'uploading' ? (
            <>
              <Loader2 size={20} className="animate-spin" style={{ color: '#fff' }} />
              <span className="text-[11px] font-medium" style={{ color: '#fff' }}>Subiendo…</span>
            </>
          ) : (
            <>
              <AlertCircle size={20} style={{ color: '#fff' }} />
              <span className="text-[11px] font-medium" style={{ color: '#fff' }}>Error al subir</span>
              <div className="flex gap-2 mt-1">
                {onRetry && (
                  <button
                    onClick={onRetry}
                    className="text-[11px] px-2 py-0.5 rounded font-medium"
                    style={{ background: '#fff', color: 'var(--error)' }}
                  >
                    Reintentar
                  </button>
                )}
                {onRemove && (
                  <button
                    onClick={onRemove}
                    className="text-[11px] px-2 py-0.5 rounded font-medium"
                    style={{ background: 'rgba(255,255,255,0.3)', color: '#fff' }}
                  >
                    Quitar
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="px-2.5 py-2" style={{ background: 'var(--bg-surface)' }}>
        <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-tertiary)' }}>{name}</p>
      </div>
    </div>
  );
}

export function AddScreenTile({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="relative rounded-[8px] transition-colors hover:bg-[var(--bg-subtle)] group"
      style={{ border: '2px dashed var(--border)' }}
    >
      <div className="w-full" style={{ paddingBottom: '62.5%' }}>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span
            className="text-[22px] font-light"
            style={{ color: 'var(--text-tertiary)' }}
          >
            +
          </span>
          <span className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
            Agregar
          </span>
        </div>
      </div>
    </button>
  );
}
