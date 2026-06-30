import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import type { KpiData } from '@/types/dashboard';

export function KpiCard({ label, value, sub, trend, trendGood }: KpiData) {
  const trendColor =
    trend === 'flat' || !trend
      ? 'var(--text-tertiary)'
      : trendGood
      ? 'var(--success)'
      : 'var(--error)';

  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;

  return (
    <div
      className="rounded-[8px] p-3.5 lg:p-5 flex flex-col gap-1.5 lg:gap-2"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
    >
      <p
        className="text-[10px] lg:text-[11px] font-semibold uppercase tracking-wider lg:tracking-[0.14em] leading-tight"
        style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}
      >
        {label}
      </p>
      <p
        className="text-[26px] lg:text-[32px] font-bold leading-none"
        style={{ color: 'var(--text-primary)' }}
      >
        {value}
      </p>
      {sub && (
        <div className="flex items-center gap-1">
          {trend && trend !== 'flat' && (
            <TrendIcon size={12} style={{ color: trendColor }} />
          )}
          <p className="text-[12px] leading-tight" style={{ color: trendColor }}>
            {sub}
          </p>
        </div>
      )}
    </div>
  );
}

export function KpiCardSkeleton() {
  return (
    <div
      className="rounded-[8px] p-5 flex flex-col gap-3"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-16" />
      <Skeleton className="h-3 w-32" />
    </div>
  );
}
