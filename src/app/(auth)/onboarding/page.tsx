'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/stores/toast';
import { X } from 'lucide-react';
import { z } from 'zod';

const emailSchema = z.string().email();

interface EmailRow {
  id: string;
  value: string;
  error?: string;
}

function makeRow(value = ''): EmailRow {
  return { id: Math.random().toString(36).slice(2), value };
}

export default function OnboardingPage() {
  const router = useRouter();
  const [rows, setRows] = useState<EmailRow[]>([makeRow(), makeRow(), makeRow()]);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const updateRow = (id: string, value: string) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, value, error: undefined } : r)));

  const removeRow = (id: string) =>
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));

  const addRow = () => {
    const row = makeRow();
    setRows((prev) => [...prev, row]);
    setTimeout(() => inputRefs.current[row.id]?.focus(), 50);
  };

  const handleKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === rows.length - 1) addRow();
      else inputRefs.current[rows[idx + 1].id]?.focus();
    }
  };

  const validate = () => {
    let valid = true;
    const updated = rows.map((row) => {
      if (!row.value.trim()) return row;
      if (!emailSchema.safeParse(row.value).success) {
        valid = false;
        return { ...row, error: 'Email inválido' };
      }
      return row;
    });
    setRows(updated);
    return valid;
  };

  const handleSend = async () => {
    if (!validate()) {
      const first = rows.find((r) => r.error);
      if (first) inputRefs.current[first.id]?.focus();
      return;
    }
    const emails = rows.map((r) => r.value.trim()).filter(Boolean);
    if (emails.length === 0) { router.push('/dashboard'); return; }

    setLoading(true);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (profile) {
        await supabase.from('profiles').insert(
          emails.map((email) => ({
            id: crypto.randomUUID(),
            full_name: email.split('@')[0],
            role: 'viewer',
            organization_id: profile.organization_id,
            status: 'invited',
          }))
        );
      }
    }

    setLoading(false);
    toast(`Invitaciones enviadas a ${emails.length} ${emails.length === 1 ? 'persona' : 'personas'}`, 'success', 3000);
    router.push('/dashboard');
  };

  return (
    <div
      className="w-full rounded-[12px] p-8"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-md)',
        maxWidth: '600px',
      }}
    >
      <div className="mb-6">
        <h1 className="text-[24px] font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Invita a tu equipo
        </h1>
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          UX Certify funciona mejor con tu equipo. Agrégalos ahora o hazlo después.
        </p>
      </div>

      <div className="flex flex-col gap-2 mb-3">
        {rows.map((row) => (
          <div key={row.id} className="flex items-start gap-2">
            <div className="flex-1">
              <Input
                id={row.id}
                type="email"
                placeholder="colega@empresa.com"
                value={row.value}
                error={row.error}
                ref={(el) => { inputRefs.current[row.id] = el; }}
                onChange={(e) => updateRow(row.id, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, row.id)}
              />
            </div>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              className="mt-[1px] w-8 h-10 flex items-center justify-center rounded-[8px] transition-colors cursor-pointer"
              style={{ color: 'var(--text-tertiary)' }}
              onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
              onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-tertiary)')}
              aria-label="Eliminar"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="text-[13px] font-medium mb-6 cursor-pointer"
        style={{ color: 'var(--accent)' }}
      >
        + Agregar otro
      </button>

      <div className="flex gap-3">
        <Button variant="secondary" size="md" onClick={() => router.push('/dashboard')} className="flex-1">
          Omitir
        </Button>
        <Button size="md" loading={loading} onClick={handleSend} className="flex-1">
          Enviar invitaciones
        </Button>
      </div>
    </div>
  );
}
