'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

export function ReviewWelcome({ firstName }: { firstName: string }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;

  return (
    <div
      className="relative flex gap-4 p-5 rounded-[12px] mb-6"
      style={{
        background: 'linear-gradient(135deg, var(--accent-subtle) 0%, var(--bg-subtle) 100%)',
        border: '1px solid var(--accent)',
      }}
    >
      <div className="text-[32px] leading-none flex-shrink-0">🎉</div>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold mb-0.5" style={{ color: 'var(--text-primary)' }}>
          {firstName ? `¡Bienvenido al equipo, ${firstName}!` : '¡Bienvenido al equipo!'}
        </p>
        <p className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          Tu cuenta está activada. Desde aquí podrás revisar certificaciones, ver pantallas,
          leer comentarios de QA y solicitar recertificación cuando el trabajo esté listo.
        </p>
      </div>
      <button
        onClick={() => setDismissed(true)}
        className="absolute top-3 right-3 w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--bg-subtle)]"
        style={{ color: 'var(--text-tertiary)' }}
      >
        <X size={14} />
      </button>
    </div>
  );
}
