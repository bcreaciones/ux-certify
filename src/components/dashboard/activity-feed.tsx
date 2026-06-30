import { Activity } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { relativeTime } from '@/lib/time';
import type { ActivityItem } from '@/types/dashboard';

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <Activity size={32} style={{ color: 'var(--text-tertiary)' }} />
        <p className="text-[14px]" style={{ color: 'var(--text-tertiary)' }}>
          Sin actividad reciente
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-0">
      {items.map((item, i) => (
        <div key={item.id} className="flex gap-3 group">
          {/* Timeline line */}
          <div className="flex flex-col items-center">
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold flex-shrink-0"
              style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
            >
              {item.actorInitials}
            </div>
            {i < items.length - 1 && (
              <div
                className="w-px flex-1 my-1"
                style={{ background: 'var(--border)', minHeight: '12px' }}
              />
            )}
          </div>
          {/* Content */}
          <div className="pb-4 flex-1 min-w-0">
            <p className="text-[13px] leading-snug" style={{ color: 'var(--text-primary)' }}>
              <span className="font-medium">{item.actorName}</span>{' '}
              <span style={{ color: 'var(--text-secondary)' }}>{item.action}</span>
            </p>
            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>
              {relativeTime(item.timestamp)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ActivityFeedSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex gap-3">
          <Skeleton className="w-7 h-7 rounded-full flex-shrink-0" />
          <div className="flex flex-col gap-2 flex-1">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}
