'use client';

import { useState, useRef, useEffect } from 'react';
import { MoreVertical, CheckCircle, XCircle, Pencil, Trash2, ImageOff } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { FIX_STATUS_COLOR, FIX_STATUS_LABEL } from '@/types/certifications';
import type { Fix, CertScreen } from '@/types/certifications';

interface FixListItemProps {
  fix: Fix;
  screens: CertScreen[];
  active: boolean;
  onClick: () => void;
  onConfirm: (fix: Fix) => void;
  onReject: (fix: Fix) => void;
  onEdit: (fix: Fix) => void;
  onDelete: (fix: Fix) => void;
  isOwner: boolean;
  isCertified: boolean;
  certStatus: string;
}

export function FixListItem({
  fix, screens, active, onClick, onConfirm, onReject, onEdit, onDelete, isOwner, isCertified, certStatus,
}: FixListItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const norm = (s: string) => s === 'open' ? 'pending' : s === 'resolved' ? 'verified' : s;
  const status = norm(fix.status) as 'pending' | 'verified' | 'new' | 'rejected' | 'confirmed';
  const statusColors = FIX_STATUS_COLOR[status] ?? FIX_STATUS_COLOR.pending;
  const statusLabel = status === 'pending' && certStatus === 'awaiting_recert'
    ? 'Pendiente por Diseño'
    : FIX_STATUS_LABEL[status];
  const screen = screens.find((s) => s.id === fix.cert_screen_id);
  const refImageUrl = (fix as any).reference_image_url as string | null;
  const thumbnail = refImageUrl || (screen?.image_url ?? null);

  const displayTitle = fix.title.length > 80 ? fix.title.slice(0, 80) + '…' : fix.title;
  const displayDesc = fix.description
    ? (fix.description.length > 300 ? fix.description.slice(0, 300) + '…' : fix.description)
    : null;

  // Owner menu: draft or awaiting_recert
  const showOwnerMenu = isOwner && !isCertified && (certStatus === 'draft' || certStatus === 'awaiting_recert');
  // Dev menu: in_review
  const showDevMenu = !isOwner && !isCertified && certStatus === 'in_review';
  const showMenu = showOwnerMenu || showDevMenu;

  useEffect(() => {
    if (!menuOpen) return;
    const handle = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [menuOpen]);

  const menuAction = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuOpen(false);
    fn();
  };

  return (
    <div
      className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 cursor-pointer transition-colors group mx-2 sm:mx-4 my-1 rounded-[8px]"
      style={{
        background: active ? 'var(--accent-subtle)' : 'var(--bg-surface)',
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
        borderLeft: `3px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
      }}
      onClick={onClick}
    >
      {/* Thumbnail / placeholder */}
      {thumbnail ? (
        <div
          className="flex-shrink-0 rounded-[6px] overflow-hidden"
          style={{ width: 52, height: 40, background: 'var(--bg-inset)', border: '1px solid var(--border)' }}
        >
          <img src={thumbnail} alt="" className="w-full h-full" style={{ objectFit: 'cover' }} />
        </div>
      ) : (
        <div
          className="flex-shrink-0 rounded-[6px] flex items-center justify-center"
          style={{ width: 52, height: 40, background: 'var(--bg-inset)', border: '1px dashed var(--border)' }}
        >
          <ImageOff size={14} style={{ color: 'var(--text-tertiary)', opacity: 0.4 }} />
        </div>
      )}

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p
          className="text-[14px] font-medium leading-snug"
          style={{ color: 'var(--text-primary)' }}
          title={fix.title}
        >
          {displayTitle}
        </p>
        {displayDesc && (
          <p className="text-[12px] mt-0.5 line-clamp-1" style={{ color: 'var(--text-secondary)' }}>
            {displayDesc}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          {screen && (
            <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{screen.name}</span>
          )}
          <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{relativeTime(fix.created_at)}</span>
        </div>
      </div>

      {/* Status */}
      <span
        className="flex-shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-[4px]"
        style={{ background: statusColors.bg, color: statusColors.text }}
      >
        {statusLabel}
      </span>

      {/* Actions menu */}
      {showMenu && (
        <div ref={menuRef} className="relative flex-shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="w-7 h-7 flex items-center justify-center rounded-[5px] transition-all opacity-0 group-hover:opacity-100"
            style={{
              color: menuOpen ? 'var(--text-primary)' : 'var(--text-tertiary)',
              background: menuOpen ? 'var(--bg-subtle)' : 'transparent',
              opacity: menuOpen ? 1 : undefined,
            }}
            title="Acciones"
          >
            <MoreVertical size={14} />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-8 z-20 rounded-[8px] py-1 shadow-lg min-w-[190px]"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            >
              {/* Owner actions — draft or awaiting_recert */}
              {showOwnerMenu && (
                <>
                  {/* During awaiting_recert: confirm or reject verified fixes */}
                  {certStatus === 'awaiting_recert' && status !== 'confirmed' && (
                    <>
                      <button
                        onClick={menuAction(() => onConfirm(fix))}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] hover:bg-[var(--bg-subtle)] text-left"
                        style={{ color: 'var(--success)' }}
                      >
                        <CheckCircle size={13} /> Confirmar OK
                      </button>
                      <button
                        onClick={menuAction(() => onReject(fix))}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] hover:bg-[var(--bg-subtle)] text-left"
                        style={{ color: 'var(--error)' }}
                      >
                        <XCircle size={13} /> Sigue con problemas
                      </button>
                      <div className="my-1" style={{ borderTop: '1px solid var(--border)' }} />
                    </>
                  )}
                  <button
                    onClick={menuAction(() => onEdit(fix))}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] hover:bg-[var(--bg-subtle)] text-left"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Pencil size={13} style={{ color: 'var(--text-tertiary)' }} /> Editar
                  </button>
                  <div className="my-1" style={{ borderTop: '1px solid var(--border)' }} />
                  <button
                    onClick={menuAction(() => onDelete(fix))}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] hover:bg-[var(--error-bg)] text-left"
                    style={{ color: 'var(--error)' }}
                  >
                    <Trash2 size={13} /> Eliminar fix
                  </button>
                </>
              )}

              {/* Dev actions — in_review */}
              {showDevMenu && (status === 'pending' || status === 'new' || status === 'rejected') && (
                <button
                  onClick={menuAction(() => onConfirm(fix))}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] hover:bg-[var(--bg-subtle)] text-left"
                  style={{ color: 'var(--success)' }}
                >
                  <CheckCircle size={13} /> Marcar como corregido
                </button>
              )}
              {showDevMenu && status === 'verified' && (
                <div className="px-3 py-2 text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                  Ya marcado como corregido
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
