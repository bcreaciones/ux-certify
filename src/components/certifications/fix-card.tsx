'use client';

import { CheckCircle, RotateCcw, Trash2, Pencil, Move } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { SEVERITY_COLOR, SEVERITY_LABEL, FIX_STATUS_LABEL, FIX_STATUS_COLOR, FIX_PIN_COLOR } from '@/types/certifications';
import type { Fix } from '@/types/certifications';

interface FixCardProps {
  fix: Fix;
  active: boolean;
  onConfirm: (fix: Fix) => void;
  onReopen: (fix: Fix) => void;
  onDelete: (fix: Fix) => void;
  onClick: () => void;
  onEdit?: (fix: Fix) => void;
  onReposition?: (fix: Fix) => void;
  canDelete?: boolean;
  isCertified?: boolean;
}

export function FixCard({
  fix, active, onConfirm, onReopen, onDelete, onClick,
  onEdit, onReposition, canDelete = true, isCertified = false,
}: FixCardProps) {
  const normalizedStatus = fix.status === ('open' as string)
    ? 'pending'
    : fix.status === ('resolved' as string)
      ? 'verified'
      : fix.status;
  const statusColors = FIX_STATUS_COLOR[normalizedStatus] ?? FIX_STATUS_COLOR.pending;
  const pinColor = FIX_PIN_COLOR[normalizedStatus] ?? FIX_PIN_COLOR.pending;

  return (
    <div
      className="rounded-[8px] p-3 cursor-pointer transition-colors"
      style={{
        background: active ? 'var(--accent-subtle)' : 'var(--bg-surface)',
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
      }}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start gap-2">
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5"
          style={{ background: pinColor, color: '#fff' }}
        >
          {fix.pin_number}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-medium leading-snug" style={{ color: 'var(--text-primary)' }}>
              {fix.title}
            </p>
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] flex-shrink-0"
              style={{ background: statusColors.bg, color: statusColors.text }}
            >
              {FIX_STATUS_LABEL[normalizedStatus] ?? normalizedStatus}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px]"
              style={{ background: SEVERITY_COLOR[fix.severity] + '22', color: SEVERITY_COLOR[fix.severity] }}
            >
              {SEVERITY_LABEL[fix.severity]}
            </span>
            <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
              {relativeTime(fix.created_at)}
            </span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mt-2 pt-2" style={{ borderTop: '1px solid var(--border)' }} onClick={(e) => e.stopPropagation()}>
        {fix.description && (
          <p className="text-[12px] mb-2" style={{ color: 'var(--text-secondary)' }}>{fix.description}</p>
        )}
        {normalizedStatus === 'verified' && fix.verified_at && (
          <p className="text-[11px] mb-2" style={{ color: 'var(--success)' }}>
            Verificado {relativeTime(fix.verified_at)}
          </p>
        )}

        {/* Action buttons — hidden when cert is certified (locked state) */}
        {!isCertified && (
          <div className="flex items-center gap-2 flex-wrap">
            {(normalizedStatus === 'pending' || normalizedStatus === 'new') && (
              <button
                onClick={() => onConfirm(fix)}
                className="flex items-center gap-1.5 text-[12px] font-medium px-2 py-1 rounded-[4px] transition-colors hover:bg-[var(--bg-inset)]"
                style={{ color: 'var(--success)' }}
              >
                <CheckCircle size={12} /> Confirmar corrección
              </button>
            )}
            {normalizedStatus === 'verified' && (
              <button
                onClick={() => onReopen(fix)}
                className="flex items-center gap-1.5 text-[12px] font-medium px-2 py-1 rounded-[4px] transition-colors hover:bg-[var(--bg-inset)]"
                style={{ color: 'var(--warning)' }}
              >
                <RotateCcw size={12} /> Reabrir
              </button>
            )}
            {onEdit && (
              <button
                onClick={() => onEdit(fix)}
                className="flex items-center gap-1.5 text-[12px] font-medium px-2 py-1 rounded-[4px] transition-colors hover:bg-[var(--bg-inset)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Pencil size={12} /> Editar
              </button>
            )}
            {onReposition && (
              <button
                onClick={() => onReposition(fix)}
                className="flex items-center gap-1.5 text-[12px] font-medium px-2 py-1 rounded-[4px] transition-colors hover:bg-[var(--bg-inset)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Move size={12} /> Mover pin
              </button>
            )}
            {canDelete && (
              <button
                onClick={() => onDelete(fix)}
                className="flex items-center gap-1.5 text-[12px] font-medium px-2 py-1 rounded-[4px] transition-colors hover:bg-[var(--error-bg)]"
                style={{ color: 'var(--error)' }}
              >
                <Trash2 size={12} /> Eliminar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
