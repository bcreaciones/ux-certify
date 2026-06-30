'use client';

import { useState } from 'react';
import { X, CheckCircle, RotateCcw, Trash2, Pencil, MapPin } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import {
  FIX_STATUS_COLOR, FIX_STATUS_LABEL, FIX_PIN_COLOR,
  SEVERITY_COLOR, SEVERITY_LABEL,
} from '@/types/certifications';
import type { Fix, CertScreen, FixSeverity } from '@/types/certifications';

const SEVERITIES: { value: FixSeverity; label: string }[] = [
  { value: 'high', label: 'Alta' },
  { value: 'medium', label: 'Media' },
  { value: 'low', label: 'Baja' },
];

interface FixDrawerProps {
  fix: Fix;
  screens: CertScreen[];
  isOwner: boolean;
  isCertified: boolean;
  onClose: () => void;
  onConfirm: (fix: Fix) => void;
  onReopen: (fix: Fix) => void;
  onDelete: (fix: Fix) => void;
  onSaveEdit: (fix: Fix, data: { title: string; description: string; severity: FixSeverity }) => Promise<void>;
}

export function FixDrawer({
  fix, screens, isOwner, isCertified, onClose, onConfirm, onReopen, onDelete, onSaveEdit,
}: FixDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(fix.title);
  const [editDesc, setEditDesc] = useState(fix.description ?? '');
  const [editSeverity, setEditSeverity] = useState<FixSeverity>(fix.severity);
  const [saving, setSaving] = useState(false);

  const norm = (s: string) =>
    s === 'open' ? 'pending' : s === 'resolved' ? 'verified' : s;
  const status = norm(fix.status) as 'pending' | 'verified' | 'new';
  const statusColors = FIX_STATUS_COLOR[status] ?? FIX_STATUS_COLOR.pending;
  const pinColor = FIX_PIN_COLOR[status] ?? FIX_PIN_COLOR.pending;
  const screen = screens.find((s) => s.id === fix.cert_screen_id);
  const refImageUrl = (fix as any).reference_image_url as string | null;

  const handleSave = async () => {
    if (!editTitle.trim()) return;
    setSaving(true);
    await onSaveEdit(fix, { title: editTitle.trim(), description: editDesc.trim(), severity: editSeverity });
    setSaving(false);
    setEditing(false);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: 'rgba(0,0,0,0.15)' }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className="fixed right-0 top-0 bottom-0 z-50 flex flex-col shadow-2xl"
        style={{
          width: 420,
          background: 'var(--bg-surface)',
          borderLeft: '1px solid var(--border)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <div
              className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0"
              style={{ background: pinColor, color: '#fff' }}
            >
              {fix.pin_number}
            </div>
            <span
              className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[3px]"
              style={{ background: statusColors.bg, color: statusColors.text }}
            >
              {FIX_STATUS_LABEL[status] ?? status}
            </span>
            {!isCertified && isOwner && !editing && (
              <button
                onClick={() => {
                  setEditTitle(fix.title);
                  setEditDesc(fix.description ?? '');
                  setEditSeverity(fix.severity);
                  setEditing(true);
                }}
                className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-[4px] hover:bg-[var(--bg-subtle)]"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Pencil size={11} /> Editar
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {editing ? (
            /* Edit mode */
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Título
                </label>
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  autoFocus
                  className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none"
                  style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  Descripción
                </label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 rounded-[6px] text-[13px] outline-none resize-none"
                  style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  Criticidad
                </label>
                <div className="flex gap-2">
                  {SEVERITIES.map((s) => (
                    <button
                      key={s.value}
                      onClick={() => setEditSeverity(s.value)}
                      className="flex-1 py-1.5 rounded-[6px] text-[12px] font-semibold transition-colors"
                      style={editSeverity === s.value
                        ? { background: SEVERITY_COLOR[s.value], color: '#fff' }
                        : { border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setEditing(false)}
                  className="flex-1 py-2 rounded-[6px] text-[13px] font-medium"
                  style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving || !editTitle.trim()}
                  className="flex-1 py-2 rounded-[6px] text-[13px] font-medium"
                  style={{ background: 'var(--accent)', color: '#fff', opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          ) : (
            /* View mode */
            <>
              <h2 className="text-[18px] font-semibold mb-3 leading-snug" style={{ color: 'var(--text-primary)' }}>
                {fix.title}
              </h2>

              {fix.description && (
                <p className="text-[14px] mb-5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {fix.description}
                </p>
              )}

              {/* Meta */}
              <div
                className="rounded-[8px] p-3 mb-5 flex flex-col gap-2"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>Criticidad</span>
                  <span
                    className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[3px]"
                    style={{ background: SEVERITY_COLOR[fix.severity] + '22', color: SEVERITY_COLOR[fix.severity] }}
                  >
                    {SEVERITY_LABEL[fix.severity]}
                  </span>
                </div>
                {screen && (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>Pantalla</span>
                    <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>{screen.name}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>Creado</span>
                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{relativeTime(fix.created_at)}</span>
                </div>
                {status === 'verified' && fix.verified_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>Verificado</span>
                    <span className="text-[11px]" style={{ color: 'var(--success)' }}>{relativeTime(fix.verified_at)}</span>
                  </div>
                )}
              </div>

              {/* Reference image */}
              {refImageUrl && (
                <div className="mb-5">
                  <p className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Imagen de referencia
                  </p>
                  <div
                    className="relative rounded-[8px] overflow-hidden"
                    style={{ border: '1px solid var(--border)' }}
                  >
                    <img
                      src={refImageUrl}
                      alt="Referencia"
                      className="w-full block"
                      style={{ maxHeight: 280, objectFit: 'contain', background: 'var(--bg-inset)' }}
                    />
                    {(fix as any).ref_pin_x !== null && (fix as any).ref_pin_y !== null && (
                      <div
                        className="absolute rounded-full pointer-events-none"
                        style={{
                          left: `${(fix as any).ref_pin_x}%`,
                          top: `${(fix as any).ref_pin_y}%`,
                          transform: 'translate(-50%, -50%)',
                          width: 20,
                          height: 20,
                          background: 'var(--accent)',
                          boxShadow: '0 0 0 2px #fff, 0 2px 5px rgba(0,0,0,0.4)',
                        }}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* Screen reference with pin (legacy) */}
              {screen?.image_url && fix.x !== null && fix.y !== null && !refImageUrl && (
                <div className="mb-5">
                  <p className="text-[11px] font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                    Ubicación en pantalla
                  </p>
                  <div
                    className="relative rounded-[8px] overflow-hidden"
                    style={{ border: '1px solid var(--border)' }}
                  >
                    <img
                      src={screen.image_url}
                      alt={screen.name}
                      className="w-full block"
                      style={{ maxHeight: 200, objectFit: 'contain', background: 'var(--bg-inset)' }}
                    />
                    <div
                      className="absolute flex items-center justify-center rounded-full text-[10px] font-bold pointer-events-none"
                      style={{
                        left: `${fix.x}%`,
                        top: `${fix.y}%`,
                        transform: 'translate(-50%, -50%)',
                        width: 22,
                        height: 22,
                        background: pinColor,
                        color: '#fff',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                      }}
                    >
                      {fix.pin_number}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Actions footer */}
        {!editing && isOwner && !isCertified && (
          <div
            className="flex-shrink-0 px-5 py-4 flex flex-col gap-2"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            {(status === 'pending' || status === 'new') && (
              <button
                onClick={() => onConfirm(fix)}
                className="w-full py-2.5 rounded-[8px] text-[14px] font-semibold flex items-center justify-center gap-2"
                style={{ background: 'var(--success)', color: '#fff' }}
              >
                <CheckCircle size={15} /> Confirmar corrección
              </button>
            )}
            {status === 'verified' && (
              <button
                onClick={() => onReopen(fix)}
                className="w-full py-2.5 rounded-[8px] text-[14px] font-semibold flex items-center justify-center gap-2"
                style={{ border: '1px solid var(--warning)', color: 'var(--warning)' }}
              >
                <RotateCcw size={15} /> Reabrir fix
              </button>
            )}
            <button
              onClick={() => onDelete(fix)}
              className="w-full py-2 rounded-[8px] text-[13px] font-medium flex items-center justify-center gap-2 hover:bg-[var(--error-bg)]"
              style={{ color: 'var(--error)' }}
            >
              <Trash2 size={13} /> Eliminar fix
            </button>
          </div>
        )}
      </div>
    </>
  );
}
