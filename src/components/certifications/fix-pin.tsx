'use client';

import { FIX_PIN_COLOR } from '@/types/certifications';
import type { Fix } from '@/types/certifications';

interface FixPinProps {
  fix: Fix;
  active: boolean;
  onClick: () => void;
}

export function FixPin({ fix, active, onClick }: FixPinProps) {
  const normalizedStatus = fix.status === ('open' as string) ? 'pending' : fix.status === ('resolved' as string) ? 'verified' : fix.status;
  const color = FIX_PIN_COLOR[normalizedStatus] ?? FIX_PIN_COLOR.pending;
  const borderColor = active ? '#fff' : 'transparent';

  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="absolute flex items-center justify-center rounded-full text-[11px] font-bold transition-transform hover:scale-110"
      style={{
        left: `${fix.x}%`,
        top: `${fix.y}%`,
        transform: 'translate(-50%, -50%)',
        width: 26,
        height: 26,
        background: color,
        color: '#fff',
        border: `2px solid ${borderColor}`,
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        zIndex: active ? 20 : 10,
      }}
      title={fix.title}
    >
      {fix.pin_number}
    </button>
  );
}

interface PendingPinProps {
  x: number;
  y: number;
  isDragging?: boolean;
  onMouseDown?: (e: React.MouseEvent) => void;
}

export function PendingPin({ x, y, isDragging, onMouseDown }: PendingPinProps) {
  return (
    <div
      onMouseDown={onMouseDown}
      className="absolute flex items-center justify-center rounded-full text-[11px] font-bold"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        transform: 'translate(-50%, -50%)',
        width: 26,
        height: 26,
        background: 'var(--accent)',
        color: '#fff',
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        zIndex: 30,
        cursor: isDragging ? 'grabbing' : 'grab',
        animation: isDragging ? 'none' : 'pulse 1s infinite',
      }}
    >
      +
    </div>
  );
}
