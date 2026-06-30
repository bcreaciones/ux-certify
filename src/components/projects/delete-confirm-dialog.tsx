'use client';

import { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteConfirmDialogProps {
  projectName: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function DeleteConfirmDialog({ projectName, onConfirm, onCancel, loading }: DeleteConfirmDialogProps) {
  const [typed, setTyped] = useState('');
  const confirmed = typed === projectName;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.4)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        className="w-full max-w-sm rounded-[12px] p-6 shadow-xl"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--error)' }}
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} style={{ color: 'var(--error)', flexShrink: 0 }} />
            <h2 className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Eliminar proyecto
            </h2>
          </div>
          <button
            onClick={onCancel}
            className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-[14px] mb-4" style={{ color: 'var(--text-secondary)' }}>
          Esta acción es irreversible. Se eliminarán todos los flujos y certificaciones asociados.
          Escribe <strong style={{ color: 'var(--text-primary)' }}>{projectName}</strong> para confirmar.
        </p>

        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={projectName}
          className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none mb-4"
          style={{
            background: 'var(--bg-subtle)',
            border: '1px solid var(--border)',
            color: 'var(--text-primary)',
          }}
          autoFocus
        />

        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2 rounded-[6px] text-[14px] font-medium hover:bg-[var(--bg-subtle)]"
            style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed || loading}
            className="flex-1 py-2 rounded-[6px] text-[14px] font-medium transition-opacity"
            style={{
              background: confirmed ? 'var(--error)' : 'var(--error-bg)',
              color: confirmed ? '#fff' : 'var(--error-text)',
              opacity: loading ? 0.7 : 1,
              cursor: confirmed ? 'pointer' : 'not-allowed',
            }}
          >
            {loading ? 'Eliminando…' : 'Eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
}
