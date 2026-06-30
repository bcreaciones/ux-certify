'use client';

import { useState, useRef, useEffect } from 'react';
import { Plus, MoreHorizontal, Users, X, Mail, ChevronDown, RefreshCw } from 'lucide-react';
import { relativeTime } from '@/lib/time';
import { useToastStore } from '@/stores/toast';
import type { TeamMember } from '@/app/(app)/team/page';

const ROLE_LABEL: Record<string, string> = { owner: 'Owner', reviewer: 'Reviewer', viewer: 'Viewer' };
const ROLE_COLOR: Record<string, { bg: string; text: string }> = {
  owner:    { bg: 'var(--accent-subtle)',  text: 'var(--accent-text)' },
  reviewer: { bg: 'var(--warning-bg)',     text: 'var(--warning)' },
  viewer:   { bg: 'var(--bg-subtle)',      text: 'var(--text-secondary)' },
};
const STATUS_LABEL: Record<string, string> = { active: 'Activo', invited: 'Pendiente', deactivated: 'Desactivado' };
const STATUS_COLOR: Record<string, { bg: string; text: string }> = {
  active:      { bg: 'var(--success-bg)', text: 'var(--success)' },
  invited:     { bg: 'var(--warning-bg)', text: 'var(--warning)' },
  deactivated: { bg: 'var(--neutral-bg)', text: 'var(--neutral)' },
};

function Avatar({ name, email }: { name: string; email: string }) {
  const initials = name.trim().split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || email.slice(0, 2).toUpperCase();
  return (
    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-[12px] font-bold" style={{ background: 'var(--accent)', color: '#fff' }}>
      {initials}
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const { bg, text } = ROLE_COLOR[role] ?? ROLE_COLOR.viewer;
  return <span className="mono-label px-2 py-0.5 rounded-[4px]" style={{ background: bg, color: text }}>{ROLE_LABEL[role] ?? role}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const { bg, text } = STATUS_COLOR[status] ?? STATUS_COLOR.active;
  return <span className="mono-label px-2 py-0.5 rounded-[4px]" style={{ background: bg, color: text }}>{STATUS_LABEL[status] ?? status}</span>;
}

/* ── Invite modal ───────────────────────────────────────── */
interface InviteRow { id: string; email: string; role: string; error?: string; }
function makeInviteRow(): InviteRow { return { id: Math.random().toString(36).slice(2), email: '', role: 'viewer' }; }

function InviteModal({ onClose, onInvited }: { onClose: () => void; onInvited: () => void }) {
  const { addToast } = useToastStore();
  const [rows, setRows] = useState<InviteRow[]>([makeInviteRow()]);
  const [loading, setLoading] = useState(false);

  const updateRow = (id: string, field: keyof InviteRow, value: string) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value, error: undefined } : r)));

  const validate = () => {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let ok = true;
    setRows((prev) => prev.map((r) => {
      if (!r.email.trim()) return r;
      if (!emailRe.test(r.email.trim())) { ok = false; return { ...r, error: 'Email inválido' }; }
      return r;
    }));
    return ok;
  };

  const handleSend = async () => {
    if (!validate()) return;
    const invites = rows.filter((r) => r.email.trim()).map((r) => ({ email: r.email.trim(), role: r.role }));
    if (!invites.length) { addToast('Ingresa al menos un email', 'warning'); return; }

    setLoading(true);
    const res = await fetch('/api/team/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invites }),
    });
    const json = await res.json();
    setLoading(false);

    if (!res.ok) { addToast(json.error ?? 'Error al enviar invitaciones', 'error'); return; }

    const errors = (json.results ?? []).filter((r: any) => !r.ok);
    if (errors.length) {
      setRows((prev) => prev.map((r) => {
        const err = errors.find((e: any) => e.email === r.email.trim());
        return err ? { ...r, error: err.error } : r;
      }));
      if (json.sent > 0) addToast(`${json.sent} invitación(es) enviada(s)`, 'success');
      return;
    }

    addToast(`${json.sent} invitación(es) enviada(s)`, 'success');
    onInvited();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.35)' }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md rounded-[12px] p-6 shadow-xl" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[17px] font-semibold" style={{ color: 'var(--text-primary)' }}>Invitar miembros</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-secondary)' }}><X size={16} /></button>
        </div>

        <div className="flex flex-col gap-2.5 mb-3">
          {rows.map((row) => (
            <div key={row.id} className="flex items-start gap-2">
              <div className="flex-1">
                <input
                  type="email"
                  placeholder="colega@empresa.com"
                  value={row.email}
                  onChange={(e) => updateRow(row.id, 'email', e.target.value)}
                  className="w-full px-3 py-2 rounded-[6px] text-[14px] outline-none"
                  style={{
                    background: 'var(--bg-subtle)',
                    border: `1px solid ${row.error ? 'var(--error)' : 'var(--border)'}`,
                    color: 'var(--text-primary)',
                  }}
                />
                {row.error && <p className="text-[11px] mt-0.5" style={{ color: 'var(--error)' }}>{row.error}</p>}
              </div>
              <select
                value={row.role}
                onChange={(e) => updateRow(row.id, 'role', e.target.value)}
                className="px-2.5 py-2 rounded-[6px] text-[13px] outline-none flex-shrink-0"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
              >
                <option value="reviewer">Reviewer</option>
                <option value="viewer">Viewer</option>
              </select>
              {rows.length > 1 && (
                <button onClick={() => setRows((p) => p.filter((r) => r.id !== row.id))} className="mt-0.5 w-8 h-9 flex items-center justify-center" style={{ color: 'var(--text-tertiary)' }}><X size={14} /></button>
              )}
            </div>
          ))}
        </div>

        <button onClick={() => setRows((p) => [...p, makeInviteRow()])} className="text-[13px] font-medium mb-5" style={{ color: 'var(--accent-text)' }}>
          + Agregar otro
        </button>

        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2 rounded-[6px] text-[13px] font-medium hover:bg-[var(--bg-subtle)]" style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
            Cancelar
          </button>
          <button onClick={handleSend} disabled={loading} className="flex-1 py-2 rounded-[6px] text-[13px] font-medium flex items-center justify-center gap-1.5" style={{ background: 'var(--accent)', color: '#fff', opacity: loading ? 0.7 : 1 }}>
            <Mail size={14} /> {loading ? 'Enviando…' : 'Enviar invitaciones'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Row actions menu ───────────────────────────────────── */
function MemberMenu({ member, currentUserId, onUpdated }: { member: TeamMember; currentUserId: string; onUpdated: (m: TeamMember) => void }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState<'deactivate' | 'remove' | null>(null);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { addToast } = useToastStore();

  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { setOpen(false); setConfirming(null); } };
    if (open) document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  if (member.id === currentUserId || member.role === 'owner') return null;

  const patch = async (body: Record<string, string>) => {
    setLoading(true);
    const res = await fetch(`/api/team/${member.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json();
    setLoading(false);
    if (!res.ok) { addToast(json.error ?? 'Error', 'error'); return; }
    onUpdated(json.profile as TeamMember);
    setOpen(false); setConfirming(null);
  };

  const handleResend = async () => {
    setLoading(true);
    const res = await fetch(`/api/team/${member.id}/resend`, { method: 'POST' });
    setLoading(false);
    if (!res.ok) { addToast('No se pudo reenviar la invitación', 'error'); return; }
    addToast('Invitación reenviada', 'success');
    setOpen(false);
  };

  const handleRemove = async () => {
    setLoading(true);
    const res = await fetch(`/api/team/${member.id}`, { method: 'DELETE' });
    setLoading(false);
    if (!res.ok) { addToast('No se pudo eliminar', 'error'); return; }
    addToast('Miembro eliminado', 'success');
    onUpdated({ ...member, organization_id: '', status: 'deactivated' } as any);
    setOpen(false); setConfirming(null);
  };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => { setOpen(!open); setConfirming(null); }} className="w-7 h-7 flex items-center justify-center rounded-[6px] hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-secondary)' }}>
        <MoreHorizontal size={15} />
      </button>

      {open && !confirming && (
        <div className="absolute right-0 top-8 z-50 w-48 rounded-[8px] py-1 shadow-lg" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          {/* Role options */}
          {member.role !== 'reviewer' && (
            <button onClick={() => patch({ role: 'reviewer' })} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-primary)' }}>
              Cambiar a Reviewer
            </button>
          )}
          {member.role !== 'viewer' && (
            <button onClick={() => patch({ role: 'viewer' })} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-primary)' }}>
              Cambiar a Viewer
            </button>
          )}
          {member.status === 'invited' && (
            <button onClick={handleResend} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--text-primary)' }}>
              <RefreshCw size={12} /> Reenviar invitación
            </button>
          )}
          {member.status === 'active' && (
            <button onClick={() => setConfirming('deactivate')} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--warning)' }}>
              Desactivar acceso
            </button>
          )}
          {member.status === 'deactivated' && (
            <button onClick={() => patch({ status: 'active' })} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--bg-subtle)]" style={{ color: 'var(--success)' }}>
              Reactivar
            </button>
          )}
          <div style={{ height: '1px', background: 'var(--border)', margin: '4px 0' }} />
          <button onClick={() => setConfirming('remove')} className="w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left hover:bg-[var(--error-bg)]" style={{ color: 'var(--error)' }}>
            Eliminar del equipo
          </button>
        </div>
      )}

      {/* Inline confirm */}
      {open && confirming && (
        <div className="absolute right-0 top-8 z-50 w-56 rounded-[8px] p-3 shadow-lg" style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          <p className="text-[13px] mb-3" style={{ color: 'var(--text-primary)' }}>
            {confirming === 'deactivate'
              ? `¿Desactivar a ${member.full_name}? Perderá el acceso pero su historial se preserva.`
              : `¿Eliminar a ${member.full_name} del equipo? Esta acción es permanente.`}
          </p>
          <div className="flex gap-2">
            <button onClick={() => setConfirming(null)} className="flex-1 py-1.5 rounded-[6px] text-[12px] hover:bg-[var(--bg-subtle)]" style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
              Cancelar
            </button>
            <button
              disabled={loading}
              onClick={confirming === 'deactivate' ? () => patch({ status: 'deactivated' }) : handleRemove}
              className="flex-1 py-1.5 rounded-[6px] text-[12px] font-medium"
              style={{ background: 'var(--error)', color: '#fff', opacity: loading ? 0.7 : 1 }}
            >
              {loading ? '…' : confirming === 'deactivate' ? 'Desactivar' : 'Eliminar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Main component ─────────────────────────────────────── */
interface TeamClientProps {
  members: TeamMember[];
  currentUserId: string;
}

export function TeamClient({ members: initial, currentUserId }: TeamClientProps) {
  const [members, setMembers] = useState<TeamMember[]>(initial);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = members.filter((m) => {
    const q = search.toLowerCase();
    return !q || m.full_name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
  });

  const handleUpdated = (updated: TeamMember) => {
    setMembers((prev) => {
      // If organization_id was cleared (removed), filter out
      if ((updated as any).organization_id === '') return prev.filter((m) => m.id !== updated.id);
      return prev.map((m) => (m.id === updated.id ? updated : m));
    });
  };

  const activeCount = members.filter((m) => m.status === 'active').length;
  const invitedCount = members.filter((m) => m.status === 'invited').length;

  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <p className="mono-label mb-0.5" style={{ color: 'var(--accent-text)' }}>Equipo</p>
          <h1 className="text-[28px] font-bold leading-tight" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
            Equipo
          </h1>
          <p className="text-[14px] mt-1" style={{ color: 'var(--text-secondary)' }}>
            {activeCount} activo{activeCount !== 1 ? 's' : ''}{invitedCount > 0 ? ` · ${invitedCount} pendiente${invitedCount !== 1 ? 's' : ''}` : ''}
          </p>
        </div>
        <button
          onClick={() => setInviteOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 rounded-[6px] text-[14px] font-medium whitespace-nowrap"
          style={{ background: 'var(--accent)', color: '#fff' }}
        >
          <Plus size={16} /> Invitar miembro
        </button>
      </div>

      {/* Search */}
      <div
        className="flex items-center gap-2 px-3 py-2 rounded-[6px] mb-5 max-w-xs"
        style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)' }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o email…"
          className="text-[13px] outline-none bg-transparent w-full"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-16 h-16 rounded-[12px] flex items-center justify-center" style={{ background: 'var(--bg-subtle)' }}>
            <Users size={28} style={{ color: 'var(--text-tertiary)' }} />
          </div>
          <p className="text-[16px] font-medium" style={{ color: 'var(--text-primary)' }}>
            {search ? 'Sin resultados' : 'Solo estás tú por ahora'}
          </p>
          <p className="text-[14px] text-center max-w-xs" style={{ color: 'var(--text-secondary)' }}>
            {search ? `Ningún miembro coincide con "${search}"` : 'Invita a tu equipo para empezar a colaborar en certificaciones.'}
          </p>
          {!search && (
            <button onClick={() => setInviteOpen(true)} className="flex items-center gap-2 px-4 py-2 rounded-[6px] text-[14px] font-medium" style={{ background: 'var(--accent)', color: '#fff' }}>
              <Plus size={15} /> Invitar miembro
            </button>
          )}
        </div>
      )}

      {/* Table */}
      {filtered.length > 0 && (
        <div className="rounded-[10px]" style={{ border: '1px solid var(--border)' }}>
          {/* Header */}
          <div className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1fr_auto_auto_auto_auto] gap-3 md:gap-4 px-4 md:px-5 py-2.5 rounded-t-[10px]" style={{ background: 'var(--bg-subtle)', borderBottom: '1px solid var(--border)' }}>
            {['Miembro', 'Rol', 'Estado', 'Desde', ''].map((h) => (
              <span key={h} className={`mono-label${h === 'Desde' ? ' hidden md:block' : ''}`} style={{ color: 'var(--text-tertiary)' }}>{h}</span>
            ))}
          </div>

          {/* Rows */}
          {filtered.map((member, i) => (
            <div
              key={member.id}
              className="grid grid-cols-[1fr_auto_auto_auto] md:grid-cols-[1fr_auto_auto_auto_auto] gap-3 md:gap-4 items-center px-4 md:px-5 py-3.5"
              style={{
                borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                borderRadius: i === filtered.length - 1 ? '0 0 10px 10px' : undefined,
                opacity: member.status === 'deactivated' ? 0.5 : 1,
              }}
            >
              {/* Member */}
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={member.full_name} email={member.email} />
                <div className="min-w-0">
                  <p className="text-[14px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {member.full_name}
                    {member.id === currentUserId && (
                      <span className="ml-1.5 text-[11px] font-normal" style={{ color: 'var(--text-tertiary)' }}>(tú)</span>
                    )}
                  </p>
                  <p className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>{member.email}</p>
                </div>
              </div>

              {/* Role */}
              <RoleBadge role={member.role} />

              {/* Status */}
              <StatusBadge status={member.status} />

              {/* Date */}
              <span className="text-[13px] whitespace-nowrap hidden md:block" style={{ color: 'var(--text-tertiary)' }}>
                {relativeTime(member.created_at)}
              </span>

              {/* Actions */}
              <div className="flex justify-end">
                <MemberMenu member={member} currentUserId={currentUserId} onUpdated={handleUpdated} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Roles legend */}
      <div className="mt-8 p-4 rounded-[8px]" style={{ background: 'var(--bg-subtle)' }}>
        <p className="mono-label mb-3" style={{ color: 'var(--text-secondary)' }}>Roles y permisos</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { role: 'owner', desc: 'Control total: proyectos, equipo, facturación.' },
            { role: 'reviewer', desc: 'Puede certificar, subir pantallas y gestionar fixes.' },
            { role: 'viewer', desc: 'Solo puede ver certificaciones compartidas y solicitar cambios.' },
          ].map(({ role, desc }) => (
            <div key={role} className="flex flex-col gap-1">
              <RoleBadge role={role} />
              <p className="text-[12px] mt-1" style={{ color: 'var(--text-secondary)' }}>{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Invite modal */}
      {inviteOpen && (
        <InviteModal
          onClose={() => setInviteOpen(false)}
          onInvited={() => {
            // Reload page to show new pending invites
            window.location.reload();
          }}
        />
      )}
    </>
  );
}
