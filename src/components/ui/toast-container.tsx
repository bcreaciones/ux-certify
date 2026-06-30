'use client';

import { useToastStore, ToastType } from '@/stores/toast';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const CONFIG: Record<ToastType, { icon: React.ReactNode; barColor: string; iconColor: string }> = {
  success: {
    icon: <CheckCircle size={16} />,
    barColor: 'var(--success)',
    iconColor: 'var(--success)',
  },
  error: {
    icon: <XCircle size={16} />,
    barColor: 'var(--error)',
    iconColor: 'var(--error)',
  },
  warning: {
    icon: <AlertTriangle size={16} />,
    barColor: 'var(--warning)',
    iconColor: 'var(--warning)',
  },
  info: {
    icon: <Info size={16} />,
    barColor: 'var(--accent)',
    iconColor: 'var(--accent)',
  },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 items-center pointer-events-none"
    >
      {toasts.map((t) => {
        const config = CONFIG[t.type];
        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center gap-3 bg-white rounded-[8px] shadow-[var(--shadow-lg)] overflow-hidden max-w-[400px] w-full animate-[slideUp_0.2s_ease-out]"
            style={{ border: '1px solid var(--border)' }}
            role="alert"
          >
            {/* Left color bar */}
            <div className="w-1 self-stretch flex-shrink-0" style={{ background: config.barColor }} />

            {/* Icon */}
            <span style={{ color: config.iconColor, flexShrink: 0 }}>{config.icon}</span>

            {/* Message */}
            <p className="text-[14px] text-[var(--text-primary)] flex-1 py-3 pr-2">{t.message}</p>

            {/* Dismiss */}
            <button
              onClick={() => removeToast(t.id)}
              className="p-3 text-[var(--text-tertiary)] hover:text-[var(--text-secondary)] cursor-pointer"
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
