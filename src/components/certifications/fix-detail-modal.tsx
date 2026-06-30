'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { X, CheckCircle, XCircle, Trash2, Pencil, ZoomIn, MapPin } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { FIX_STATUS_COLOR, FIX_STATUS_LABEL, FIX_PIN_COLOR } from '@/types/certifications';
import type { Fix, CertScreen } from '@/types/certifications';

interface FixDetailModalProps {
  fix: Fix;
  screens: CertScreen[];
  isOwner: boolean;
  isCertified: boolean;
  certStatus: string;
  onClose: () => void;
  onConfirm: (fix: Fix) => Promise<void>;
  onReject: (fix: Fix) => Promise<void>;
  onDelete: (fix: Fix) => Promise<void>;
  onSaveEdit: (fix: Fix, data: { title: string; description: string }) => Promise<void>;
}

export function FixDetailModal({
  fix, screens, isOwner, isCertified, certStatus, onClose, onConfirm, onReject, onDelete, onSaveEdit,
}: FixDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(fix.title);
  const [editDesc, setEditDesc] = useState(fix.description ?? '');
  const [saving, setSaving] = useState(false);
  const [acting, setActing] = useState(false);
  const [imageZoomed, setImageZoomed] = useState(false);
  const [repositioningPin, setRepositioningPin] = useState(false);
  const [pinX, setPinX] = useState<number | null>((fix as any).ref_pin_x ?? null);
  const [pinY, setPinY] = useState<number | null>((fix as any).ref_pin_y ?? null);
  const imageRef = useRef<HTMLDivElement>(null);

  const norm = (s: string) => s === 'open' ? 'pending' : s === 'resolved' ? 'verified' : s;
  const fixStatus = norm(fix.status) as 'pending' | 'verified' | 'new' | 'rejected' | 'confirmed';
  const statusColors = FIX_STATUS_COLOR[fixStatus] ?? FIX_STATUS_COLOR.pending;
  const pinColor = FIX_PIN_COLOR[fixStatus] ?? FIX_PIN_COLOR.pending;
  const statusLabel = fixStatus === 'pending' && certStatus === 'awaiting_recert'
    ? 'Pendiente por Diseño'
    : FIX_STATUS_LABEL[fixStatus];
  const screen = screens.find((s) => s.id === fix.cert_screen_id);
  const refImageUrl = (fix as any).reference_image_url as string | null;
  const imageToShow = refImageUrl || (screen?.image_url ?? null);

  useEffect(() => {
    const handle = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (imageZoomed) { setImageZoomed(false); } else { onClose(); } } };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [imageZoomed, onClose]);

  const handleSave = async () => {
    if (!editTitle.trim()) return;
    setSaving(true);
    await onSaveEdit(fix, { title: editTitle.trim(), description: editDesc.trim() });
    setSaving(false);
    setEditing(false);
  };

  const handleConfirm = async () => {
    setActing(true);
    await onConfirm(fix);
    setActing(false);
    onClose();
  };

  const handleReject = async () => {
    setActing(true);
    await onReject(fix);
    setActing(false);
    onClose();
  };

  const handleDelete = async () => {
    if (!confirm('¿Eliminar este fix?')) return;
    setActing(true);
    await onDelete(fix);
    setActing(false);
    onClose();
  };

  const handleImageClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!repositioningPin || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    setPinX(((e.clientX - rect.left) / rect.width) * 100);
    setPinY(((e.clientY - rect.top) / rect.height) * 100);
  }, [repositioningPin]);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40"
        style={{ background: 'rgba(0,0,0,0.45)' }}
        onClick={imageZoomed ? () => setImageZoomed(false) : onClose}
      />

      {/* Zoomed image overlay */}
      {imageZoomed && imageToShow && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-8"
          onClick={() => setImageZoomed(false)}
        >
          <img
            src={imageToShow}
            alt="Zoom"
            className="max-w-full max-h-full rounded-[8px] shadow-2xl"
            style={{ objectFit: 'contain' }}
          />
          <button
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full"
            style={{ background: 'rgba(0,0,0,0.6)', color: '#fff' }}
            onClick={() => setImageZoomed(false)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
      >
        <div
          className="w-full max-w-2xl rounded-[16px] shadow-2xl flex flex-col pointer-events-auto"
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            maxHeight: '90vh',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 flex-shrink-0 gap-2"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-bold flex-shrink-0"
                style={{ background: pinColor, color: '#fff' }}
              >
                {fix.pin_number}
              </div>
              <span
                className="text-[12px] font-semibold px-2 py-0.5 rounded-[4px]"
                style={{ background: statusColors.bg, color: statusColors.text }}
              >
                {statusLabel}
              </span>
              {screen && (
                <span className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                  {screen.name}
                </span>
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
          <div className="flex-1 overflow-y-auto">
            {/* Image section */}
            {imageToShow && (
              <div
                className="relative"
                style={{ background: 'var(--bg-inset)', borderBottom: '1px solid var(--border)' }}
              >
                <div
                  ref={imageRef}
                  className="relative select-none"
                  style={{ cursor: repositioningPin ? 'crosshair' : imageZoomed ? 'default' : 'default' }}
                  onClick={handleImageClick}
                >
                  <img
                    src={imageToShow}
                    alt="Referencia"
                    className="w-full block"
                    style={{ maxHeight: 320, objectFit: 'contain' }}
                    draggable={false}
                  />
                  {/* Pin */}
                  {pinX !== null && pinY !== null && !repositioningPin && (
                    <div
                      className="absolute rounded-full pointer-events-none flex items-center justify-center text-[10px] font-bold"
                      style={{
                        left: `${pinX}%`,
                        top: `${pinY}%`,
                        transform: 'translate(-50%, -50%)',
                        width: 22,
                        height: 22,
                        background: pinColor,
                        color: '#fff',
                        boxShadow: '0 0 0 2px #fff, 0 2px 6px rgba(0,0,0,0.4)',
                      }}
                    >
                      {fix.pin_number}
                    </div>
                  )}
                </div>

                {/* Image controls */}
                <div className="absolute bottom-2 right-2 flex gap-1">
                  <button
                    onClick={() => setImageZoomed(true)}
                    className="flex items-center gap-1 px-2 py-1 rounded-[5px] text-[11px] font-medium"
                    style={{ background: 'rgba(0,0,0,0.55)', color: '#fff', backdropFilter: 'blur(4px)' }}
                    title="Ver en grande"
                  >
                    <ZoomIn size={11} />
                  </button>
                  {isOwner && !isCertified && refImageUrl && (
                    <button
                      onClick={() => setRepositioningPin((v) => !v)}
                      className="flex items-center gap-1 px-2 py-1 rounded-[5px] text-[11px] font-medium"
                      style={{
                        background: repositioningPin ? 'var(--accent)' : 'rgba(0,0,0,0.55)',
                        color: '#fff',
                        backdropFilter: 'blur(4px)',
                      }}
                      title="Mover pin"
                    >
                      <MapPin size={11} /> {repositioningPin ? 'Clic para colocar' : 'Mover pin'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Content */}
            <div className="px-4 sm:px-6 py-4 sm:py-5">
              {editing ? (
                <div className="flex flex-col gap-3">
                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Título</label>
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      autoFocus
                      className="w-full px-3 py-2 rounded-[6px] text-[15px] font-medium outline-none"
                      style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>Descripción</label>
                    <textarea
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      rows={4}
                      className="w-full px-3 py-2 rounded-[6px] text-[13px] outline-none resize-none"
                      style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditing(false)} className="flex-1 py-2 rounded-[6px] text-[13px] font-medium" style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      Cancelar
                    </button>
                    <button onClick={handleSave} disabled={saving || !editTitle.trim()} className="flex-1 py-2 rounded-[6px] text-[13px] font-medium" style={{ background: 'var(--accent)', color: '#fff', opacity: saving ? 0.7 : 1 }}>
                      {saving ? 'Guardando…' : 'Guardar'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Title row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h2 className="text-[20px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                      {fix.title}
                    </h2>
                    {isOwner && !isCertified && (certStatus === 'draft' || certStatus === 'awaiting_recert') && (
                      <button
                        onClick={() => { setEditTitle(fix.title); setEditDesc(fix.description ?? ''); setEditing(true); }}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[12px] font-medium flex-shrink-0 hover:bg-[var(--bg-subtle)]"
                        style={{ color: 'var(--text-tertiary)', border: '1px solid var(--border)' }}
                      >
                        <Pencil size={11} /> Editar
                      </button>
                    )}
                  </div>

                  {/* Description */}
                  {fix.description ? (
                    <p className="text-[14px] leading-relaxed mb-5" style={{ color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                      {fix.description}
                    </p>
                  ) : (
                    <p className="text-[14px] mb-5 italic" style={{ color: 'var(--text-tertiary)' }}>Sin descripción</p>
                  )}

                  {/* Meta */}
                  <div
                    className="rounded-[8px] px-4 py-3 flex flex-wrap gap-x-6 gap-y-2"
                    style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>Estado</span>
                      <span className="text-[13px] font-medium" style={{ color: statusColors.text }}>{statusLabel}</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>Creado</span>
                      <span className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>{relativeTime(fix.created_at)}</span>
                    </div>
                    {fixStatus === 'verified' && fix.verified_at && (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] uppercase tracking-wide" style={{ color: 'var(--text-tertiary)' }}>Verificado</span>
                        <span className="text-[13px]" style={{ color: 'var(--success)' }}>{relativeTime(fix.verified_at)}</span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Actions footer — only render when there are actions to show */}
          {!editing && !isCertified && (
            (!isOwner && certStatus === 'in_review' && (fixStatus === 'pending' || fixStatus === 'new' || fixStatus === 'rejected')) ||
            (isOwner && certStatus === 'awaiting_recert') ||
            (isOwner && (certStatus === 'draft' || certStatus === 'awaiting_recert'))
          ) && (
            <div
              className="flex-shrink-0 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-2 flex-wrap"
              style={{ borderTop: '1px solid var(--border)' }}
            >
              {/* Dev: mark fix as done during in_review */}
              {!isOwner && certStatus === 'in_review' && (fixStatus === 'pending' || fixStatus === 'new' || fixStatus === 'rejected') && (
                <button
                  onClick={handleConfirm}
                  disabled={acting}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-[8px] text-[14px] font-semibold"
                  style={{ background: 'var(--success)', color: '#fff', opacity: acting ? 0.7 : 1 }}
                >
                  <CheckCircle size={15} /> {acting ? 'Guardando…' : 'Marcar como corregido'}
                </button>
              )}

              {/* Designer: review fix during awaiting_recert (not already confirmed) */}
              {isOwner && certStatus === 'awaiting_recert' && fixStatus !== 'confirmed' && (
                <>
                  <button
                    onClick={handleConfirm}
                    disabled={acting}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-[8px] text-[14px] font-semibold"
                    style={{ background: 'var(--success)', color: '#fff', opacity: acting ? 0.7 : 1 }}
                  >
                    <CheckCircle size={15} /> {acting ? 'Guardando…' : 'Confirmar OK'}
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={acting}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-[8px] text-[14px] font-semibold"
                    style={{ border: '1px solid var(--error)', color: 'var(--error)', opacity: acting ? 0.7 : 1 }}
                  >
                    <XCircle size={15} /> {acting ? 'Guardando…' : 'Sigue con problemas'}
                  </button>
                </>
              )}

              {/* Designer: delete in draft or awaiting_recert */}
              {isOwner && (certStatus === 'draft' || certStatus === 'awaiting_recert') && (
                <button
                  onClick={handleDelete}
                  disabled={acting}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-[8px] text-[13px] font-medium ml-auto hover:bg-[var(--error-bg)] transition-colors"
                  style={{ color: 'var(--error)' }}
                >
                  <Trash2 size={13} /> Eliminar
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
