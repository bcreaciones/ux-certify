'use client';

import { useState, useRef, useCallback } from 'react';
import { X, ImagePlus, Loader2, XCircle } from 'lucide-react';
import type { CertScreen } from '@/types/certifications';

interface CreateData {
  title: string;
  description: string;
  certScreenId: string | null;
  referenceImageUrl: string | null;
  refPinX: number | null;
  refPinY: number | null;
}

interface FixCreateModalProps {
  screens: CertScreen[];
  onSave: (data: CreateData) => Promise<void>;
  onCancel: () => void;
}

interface RefImage {
  previewUrl: string;
  uploadedUrl?: string;
  error?: boolean;
}

export function FixCreateModal({ screens, onSave, onCancel }: FixCreateModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [certScreenId, setCertScreenId] = useState<string | null>(null);
  const [refImage, setRefImage] = useState<RefImage | null>(null);
  const [refPinX, setRefPinX] = useState<number | null>(null);
  const [refPinY, setRefPinY] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewRef = useRef<HTMLDivElement>(null);

  const uploadImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const previewUrl = URL.createObjectURL(file);
    setRefImage({ previewUrl });
    setRefPinX(null);
    setRefPinY(null);
    setUploading(true);
    const form = new FormData();
    form.append('image', file);
    const res = await fetch('/api/fixes/image', { method: 'POST', body: form });
    setUploading(false);
    if (!res.ok) { setRefImage({ previewUrl, error: true }); return; }
    const { url } = await res.json();
    setRefImage({ previewUrl, uploadedUrl: url });
  }, []);

  const handlePaste = (e: React.ClipboardEvent) => {
    e.stopPropagation();
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'));
    const file = item?.getAsFile();
    if (file) uploadImage(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadImage(file);
  };

  const handleImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imagePreviewRef.current) return;
    const rect = imagePreviewRef.current.getBoundingClientRect();
    setRefPinX(((e.clientX - rect.left) / rect.width) * 100);
    setRefPinY(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleSave = async () => {
    if (!title.trim() || uploading) return;
    setSaving(true);
    await onSave({
      title: title.trim(),
      description: description.trim(),
      certScreenId,
      referenceImageUrl: refImage?.uploadedUrl ?? null,
      refPinX,
      refPinY,
    });
    setSaving(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.4)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        className="w-full max-w-lg rounded-[14px] shadow-2xl flex flex-col"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0" style={{ borderBottom: '1px solid var(--border)' }}>
          <p className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>Nuevo fix</p>
          <button onClick={onCancel} className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-secondary)' }}>
            <X size={15} />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">

          {/* Title */}
          <div>
            <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Nombre de la sección o pantalla <span style={{ color: 'var(--error)' }}>*</span>
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) handleSave(); }}
              placeholder="Ej: Home, Checkout, Modal de confirmación…"
              autoFocus
              className="w-full px-3 py-2.5 rounded-[8px] text-[14px] outline-none"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Descripción del hallazgo
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onPaste={handlePaste}
              placeholder="Describe el hallazgo o problema encontrado…"
              rows={3}
              className="w-full px-3 py-2.5 rounded-[8px] text-[13px] outline-none resize-none"
              style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Screen picker */}
          {screens.length > 0 && (
            <div>
              <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Pantalla o sección
              </label>
              <select
                value={certScreenId ?? ''}
                onChange={(e) => setCertScreenId(e.target.value || null)}
                className="w-full px-3 py-2.5 rounded-[8px] text-[13px] outline-none"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              >
                <option value="">Sin pantalla específica</option>
                {screens.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Image */}
          <div>
            <label className="block text-[12px] font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Imagen del Hallazgo
            </label>

            {!refImage ? (
              <div
                tabIndex={0}
                role="button"
                aria-label="Área de imagen"
                onPaste={handlePaste}
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-[8px] flex flex-col items-center justify-center gap-2 py-6 cursor-pointer outline-none transition-colors"
                style={{
                  border: `1.5px dashed ${isDragOver ? 'var(--accent)' : 'var(--border)'}`,
                  background: isDragOver ? 'var(--accent-subtle)' : 'var(--bg-subtle)',
                }}
              >
                <ImagePlus size={22} style={{ color: isDragOver ? 'var(--accent)' : 'var(--text-tertiary)' }} />
                <div className="text-center">
                  <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                    <span style={{ color: 'var(--accent-text)', fontWeight: 500 }}>Haz clic</span>{' '}o arrastra una imagen
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
                    También puedes pegar con{' '}
                    <kbd className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'var(--bg-inset)' }}>Ctrl+V</kbd>
                    {' '}en el campo de descripción
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-[8px] overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                <div ref={imagePreviewRef} className="relative cursor-crosshair select-none" onClick={handleImageClick}>
                  <img
                    src={refImage.previewUrl}
                    alt="Referencia"
                    className="w-full block"
                    style={{ maxHeight: 200, objectFit: 'contain', background: 'var(--bg-inset)' }}
                    draggable={false}
                  />
                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.4)' }}>
                      <Loader2 size={22} className="animate-spin" style={{ color: '#fff' }} />
                    </div>
                  )}
                  {refImage.error && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ background: 'rgba(0,0,0,0.5)' }}>
                      <p className="text-[12px] text-white font-medium">Error al subir imagen</p>
                    </div>
                  )}
                  {refPinX !== null && refPinY !== null && (
                    <div
                      className="absolute rounded-full pointer-events-none"
                      style={{
                        left: `${refPinX}%`, top: `${refPinY}%`,
                        transform: 'translate(-50%, -50%)',
                        width: 18, height: 18,
                        background: 'var(--accent)',
                        boxShadow: '0 0 0 2px #fff, 0 2px 4px rgba(0,0,0,0.4)',
                      }}
                    />
                  )}
                </div>
                <div className="flex items-center justify-between px-3 py-2" style={{ background: 'var(--bg-subtle)', borderTop: '1px solid var(--border)' }}>
                  <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                    {refPinX !== null ? '📍 Pin marcado · clic para mover' : 'Clic en la imagen para marcar el punto exacto'}
                  </p>
                  <button
                    onClick={() => { URL.revokeObjectURL(refImage.previewUrl); setRefImage(null); setRefPinX(null); setRefPinY(null); }}
                    className="flex items-center gap-1 text-[11px] hover:opacity-70"
                    style={{ color: 'var(--error)' }}
                  >
                    <XCircle size={11} /> Quitar
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); e.target.value = ''; }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-[8px] text-[13px] font-medium" style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim() || uploading || saving}
            className="flex-1 py-2.5 rounded-[8px] text-[13px] font-semibold"
            style={{
              background: title.trim() && !uploading ? 'var(--accent)' : 'var(--bg-inset)',
              color: title.trim() && !uploading ? '#fff' : 'var(--text-tertiary)',
            }}
          >
            {saving ? 'Creando…' : uploading ? 'Subiendo imagen…' : 'Crear fix'}
          </button>
        </div>
      </div>
    </div>
  );
}
