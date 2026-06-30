'use client';

import { useRef, useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface FixCreatePopoverProps {
  x: number;
  y: number;
  onSave: (data: { title: string; description: string }) => void;
  onCancel: () => void;
  onReposition: () => void;
}

export function FixCreatePopover({ x, y, onSave, onCancel }: FixCreatePopoverProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onCancel]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({ title: title.trim(), description: description.trim() });
  };

  const popLeft = x > 65 ? 'auto' : '100%';
  const popRight = x > 65 ? '100%' : 'auto';
  const popTop = y > 60 ? 'auto' : '0';
  const popBottom = y > 60 ? '0' : 'auto';

  return (
    <div
      className="absolute z-40 w-60 rounded-[10px] shadow-xl p-4"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        left: popLeft,
        right: popRight,
        top: popTop,
        bottom: popBottom,
        marginLeft: x <= 65 ? 10 : 0,
        marginRight: x > 65 ? 10 : 0,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between mb-3">
        <p className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>Nuevo fix</p>
        <button onClick={onCancel} className="w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-secondary)' }}>
          <X size={13} />
        </button>
      </div>

      <input
        ref={titleRef}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
        placeholder="¿Cuál es el problema?"
        className="w-full px-2.5 py-1.5 rounded-[6px] text-[13px] outline-none mb-2"
        style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
      />

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Detalles opcionales…"
        rows={2}
        className="w-full px-2.5 py-1.5 rounded-[6px] text-[13px] outline-none mb-3 resize-none"
        style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
      />

      <p className="text-[11px] mb-3" style={{ color: 'var(--text-tertiary)' }}>
        Arrastra el pin para cambiar su posición
      </p>

      <div className="flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 py-1.5 rounded-[6px] text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
          style={{ border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
        >
          Cancelar
        </button>
        <button
          onClick={handleSave}
          disabled={!title.trim()}
          className="flex-1 py-1.5 rounded-[6px] text-[12px] font-medium"
          style={{
            background: title.trim() ? 'var(--accent)' : 'var(--bg-inset)',
            color: title.trim() ? '#fff' : 'var(--text-tertiary)',
          }}
        >
          Guardar
        </button>
      </div>
    </div>
  );
}
