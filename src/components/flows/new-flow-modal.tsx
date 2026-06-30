'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toast';

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido').max(80, 'Máximo 80 caracteres'),
});
type FormData = z.infer<typeof schema>;

interface NewFlowModalProps {
  open: boolean;
  projectId: string;
  onClose: () => void;
  onCreated: (flowId: string) => void;
}

export function NewFlowModal({ open, projectId, onClose, onCreated }: NewFlowModalProps) {
  const { addToast } = useToastStore();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (open) reset({ name: '' });
  }, [open, reset]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const onSubmit = async (data: FormData) => {
    const res = await fetch('/api/flows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, name: data.name }),
    });
    const json = await res.json();
    if (!res.ok) {
      addToast(json.error ?? 'No se pudo crear el flujo', 'error');
      return;
    }
    addToast('Flujo creado', 'success');
    onCreated(json.flow.id);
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
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold" style={{ color: 'var(--text-primary)' }}>Nuevo flujo</h2>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Nombre del flujo <span style={{ color: 'var(--error)' }}>*</span>
            </label>
            <input
              {...register('name')}
              placeholder="Ej. Checkout"
              autoFocus
              className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none"
              style={{
                background: 'var(--bg-subtle)',
                border: `1px solid ${errors.name ? 'var(--error)' : 'var(--border)'}`,
                color: 'var(--text-primary)',
              }}
            />
            {errors.name && (
              <p className="text-[12px]" style={{ color: 'var(--error)' }}>{errors.name.message}</p>
            )}
            <p className="text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
              Podrás pegar pantallas después de crearlo.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-[6px] text-[14px] font-medium hover:bg-[var(--bg-subtle)]"
              style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2 rounded-[6px] text-[14px] font-medium"
              style={{
                background: 'var(--accent)',
                color: 'var(--text-on-accent)',
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting ? 'Creando…' : 'Crear flujo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
