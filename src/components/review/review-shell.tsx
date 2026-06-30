'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LogOut, ChevronDown } from 'lucide-react';

interface ReviewShellProps {
  fullName?: string | null;
  email?: string;
  children: React.ReactNode;
}

export function ReviewShell({ fullName, email, children }: ReviewShellProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  const initials = (fullName ?? email ?? '?')
    .trim()
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg-page)' }}>
      {/* Minimal header */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between px-6"
        style={{
          height: 56,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-[6px] flex items-center justify-center text-[11px] font-bold text-white"
            style={{ background: 'var(--accent)' }}
          >
            UX
          </div>
          <span className="text-[14px] font-semibold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            UX Certify
          </span>
          <span
            className="ml-2 text-[11px] px-2 py-0.5 rounded-full font-medium"
            style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
          >
            Portal de revisión
          </span>
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] hover:bg-[var(--bg-subtle)] transition-colors"
            style={{ color: 'var(--text-primary)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white flex-shrink-0"
              style={{ background: 'var(--accent)' }}
            >
              {initials}
            </div>
            <span className="text-[13px] hidden sm:block">{fullName ?? email}</span>
            <ChevronDown size={14} style={{ color: 'var(--text-tertiary)' }} />
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 top-full mt-1 w-44 rounded-[8px] py-1 shadow-lg z-50"
              style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
            >
              <div className="px-3 py-2 border-b" style={{ borderColor: 'var(--border)' }}>
                <p className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>{fullName}</p>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>{email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]"
                style={{ color: 'var(--error)' }}
              >
                <LogOut size={13} /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
