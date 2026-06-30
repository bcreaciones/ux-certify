import { AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react';
import type { AttentionItem } from '@/types/dashboard';

export function AttentionStrip({ items }: { items: AttentionItem[] }) {
  if (!items.length) return null;

  return (
    <div
      className="rounded-[8px] p-4 flex flex-col gap-2"
      style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning)' }}
    >
      <p className="mono-label" style={{ color: 'var(--warning)' }}>
        Requieren atención
      </p>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const Icon = item.severity === 'error' ? AlertCircle : AlertTriangle;
          const color = item.severity === 'error' ? 'var(--error)' : 'var(--warning)';

          return (
            <a
              key={item.id}
              href={item.href}
              className="flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon size={14} style={{ color, flexShrink: 0 }} />
                <span
                  className="text-[14px] font-medium truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.title}
                </span>
                <span
                  className="text-[12px] hidden sm:inline"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.meta}
                </span>
              </div>
              <ArrowRight
                size={14}
                className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ color: 'var(--text-secondary)' }}
              />
            </a>
          );
        })}
      </div>
    </div>
  );
}
