'use client';

import { useEffect, useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { useToastStore } from '@/stores/toast';

interface NewCertModalProps {
  open: boolean;
  flowId: string;
  flowName: string;
  onClose: () => void;
  onCreated: (certId: string) => void;
}

export function NewCertModal({ open, flowId, flowName, onClose, onCreated }: NewCertModalProps) {
  const { addToast } = useToastStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const handleCreate = async () => {
    setLoading(true);
    const res = await fetch('/api/certifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flowId }),
    });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { addToast(json.error ?? 'No se pudo crear la certificación', 'error'); return; }
    if (json.existed) {
      addToast('Ya existe una certificación de hoy — abriendo', 'info');
    } else {
      addToast('Certificación creada', 'success');
    }
    onCreated(json.certification.id);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.35)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-sm rounded-[12px] p-6 shadow-xl"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
            <h2 className="text-[17px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Iniciar certificación
            </h2>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-secondary)' }}>
            <X size={16} />
          </button>
        </div>

        <p className="text-[14px] mb-5" style={{ color: 'var(--text-secondary)' }}>
          Se abrirá la certificación activa de{' '}
          <strong style={{ color: 'var(--text-primary)' }}>{flowName}</strong>.
          <br /><br />
          Si ya existe una certificación para hoy, se continuará con esa misma.
        </p>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-[6px] text-[14px] font-medium hover:bg-[var(--bg-subtle)]"
            style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={loading}
            className="flex-1 py-2 rounded-[6px] text-[14px] font-medium"
            style={{ background: 'var(--accent)', color: '#fff', opacity: loading ? 0.7 : 1 }}
          >
            {loading ? 'Abriendo…' : 'Abrir certificación'}
          </button>
        </div>
      </div>
    </div>
  );
}
