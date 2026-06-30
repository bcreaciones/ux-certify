'use client';

import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { useToastStore } from '@/stores/toast';

const schema = z.object({
  name: z.string().min(1, 'El nombre es requerido').max(80, 'Máximo 80 caracteres'),
  description: z.string().max(200, 'Máximo 200 caracteres').optional(),
});

type FormData = z.infer<typeof schema>;

interface NewProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  editProject?: { id: string; name: string; description: string | null } | null;
}

export function NewProjectModal({ open, onClose, onCreated, editProject }: NewProjectModalProps) {
  const { addToast } = useToastStore();
  const dialogRef = useRef<HTMLDivElement>(null);
  const isEditing = !!editProject;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset({
        name: editProject?.name ?? '',
        description: editProject?.description ?? '',
      });
    }
  }, [open, editProject, reset]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const onSubmit = async (data: FormData) => {
    const url = isEditing ? `/api/projects/${editProject!.id}` : '/api/projects';
    const method = isEditing ? 'PATCH' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const json = await res.json();

    if (res.status === 409) {
      setError('name', { message: 'Ya existe un proyecto con ese nombre' });
      return;
    }
    if (!res.ok) {
      addToast(json.error ?? (isEditing ? 'No se pudo actualizar el proyecto' : 'No se pudo crear el proyecto'), 'error');
      return;
    }

    addToast(isEditing ? 'Proyecto actualizado' : 'Proyecto creado', 'success');
    onCreated();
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
        ref={dialogRef}
        className="w-full max-w-md rounded-[12px] p-6 shadow-xl"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold" style={{ color: 'var(--text-primary)' }}>
            {isEditing ? 'Editar proyecto' : 'Nuevo proyecto'}
          </h2>
          <button
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--bg-subtle)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {/* Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Nombre del proyecto <span style={{ color: 'var(--error)' }}>*</span>
            </label>
            <input
              {...register('name')}
              placeholder="Ej. App móvil v2"
              autoFocus
              className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none transition-colors"
              style={{
                background: 'var(--bg-subtle)',
                border: `1px solid ${errors.name ? 'var(--error)' : 'var(--border)'}`,
                color: 'var(--text-primary)',
              }}
            />
            {errors.name && (
              <p className="text-[12px]" style={{ color: 'var(--error)' }}>{errors.name.message}</p>
            )}
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium" style={{ color: 'var(--text-primary)' }}>
              Descripción <span style={{ color: 'var(--text-tertiary)' }}>(opcional)</span>
            </label>
            <textarea
              {...register('description')}
              placeholder="¿De qué trata este proyecto?"
              rows={2}
              className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none resize-none transition-colors"
              style={{
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-[6px] text-[14px] font-medium transition-colors hover:bg-[var(--bg-subtle)]"
              style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2 rounded-[6px] text-[14px] font-medium transition-opacity"
              style={{
                background: 'var(--accent)',
                color: 'var(--text-on-accent)',
                opacity: isSubmitting ? 0.7 : 1,
              }}
            >
              {isSubmitting
                ? (isEditing ? 'Guardando…' : 'Creando…')
                : (isEditing ? 'Guardar cambios' : 'Crear proyecto')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
