'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Building2, Lock, LogOut, Check, Loader2,
  Eye, EyeOff, Mail, Shield, Calendar, Users,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToastStore } from '@/stores/toast';
import { ROLE_LABELS, type Role, type OrgPlan } from '@/types';

interface SettingsProfile {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  memberSince: string;
}

interface SettingsOrg {
  id: string;
  name: string;
  plan: OrgPlan;
  createdAt: string;
  memberCount: number;
}

interface SettingsClientProps {
  profile: SettingsProfile;
  organization: SettingsOrg | null;
}

const PLAN_LABEL: Record<OrgPlan, string> = {
  starter: 'Starter',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
}

// ─── Section shell ───────────────────────────────────────────────────────────

function Section({ icon: Icon, title, description, children }: {
  icon: React.ElementType; title: string; description?: string; children: React.ReactNode;
}) {
  return (
    <section
      className="rounded-[12px] overflow-hidden"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)' }}
    >
      <div
        className="flex items-start gap-3 px-5 sm:px-6 py-4"
        style={{ borderBottom: '1px solid var(--border)' }}
      >
        <div
          className="w-8 h-8 rounded-[8px] flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--accent-subtle)' }}
        >
          <Icon size={15} style={{ color: 'var(--accent-text)' }} />
        </div>
        <div>
          <h2 className="text-[15px] font-semibold leading-tight" style={{ color: 'var(--text-primary)' }}>{title}</h2>
          {description && <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>{description}</p>}
        </div>
      </div>
      <div className="px-5 sm:px-6 py-5">{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</label>
      {children}
    </div>
  );
}

const inputStyle = {
  background: 'var(--bg-subtle)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
};

// ─── Profile section ──────────────────────────────────────────────────────────

function ProfileSection({ profile }: { profile: SettingsProfile }) {
  const { addToast } = useToastStore();
  const router = useRouter();
  const [name, setName] = useState(profile.fullName);
  const [saving, setSaving] = useState(false);

  const dirty = name.trim() !== profile.fullName && name.trim().length > 0;

  const save = async () => {
    setSaving(true);
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName: name.trim() }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) { addToast(json.error ?? 'No se pudo guardar', 'error'); return; }
    addToast('Perfil actualizado', 'success');
    router.refresh();
  };

  return (
    <Section icon={User} title="Perfil" description="Tu información personal">
      <div className="flex flex-col gap-4">
        <Field label="Nombre completo">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            className="px-3 py-2 rounded-[8px] text-[14px] outline-none w-full max-w-sm"
            style={inputStyle}
          />
        </Field>

        <Field label="Email">
          <div className="flex items-center gap-2 px-3 py-2 rounded-[8px] max-w-sm"
            style={{ background: 'var(--bg-inset)', border: '1px solid var(--border)' }}>
            <Mail size={14} style={{ color: 'var(--text-tertiary)' }} />
            <span className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>{profile.email}</span>
          </div>
        </Field>

        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Rol</span>
            <span className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--text-primary)' }}>
              <Shield size={13} style={{ color: 'var(--accent-text)' }} /> {ROLE_LABELS[profile.role]}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Miembro desde</span>
            <span className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--text-primary)' }}>
              <Calendar size={13} style={{ color: 'var(--text-tertiary)' }} /> {fmtDate(profile.memberSince)}
            </span>
          </div>
        </div>

        <div>
          <button
            onClick={save}
            disabled={!dirty || saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {saving ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : <><Check size={14} /> Guardar cambios</>}
          </button>
        </div>
      </div>
    </Section>
  );
}

// ─── Organization section ──────────────────────────────────────────────────────

function OrganizationSection({ org, isOwner }: { org: SettingsOrg; isOwner: boolean }) {
  const { addToast } = useToastStore();
  const router = useRouter();
  const [name, setName] = useState(org.name);
  const [saving, setSaving] = useState(false);

  const dirty = name.trim() !== org.name && name.trim().length > 0;

  const save = async () => {
    setSaving(true);
    const res = await fetch('/api/organization', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() }),
    });
    const json = await res.json();
    setSaving(false);
    if (!res.ok) { addToast(json.error ?? 'No se pudo guardar', 'error'); return; }
    addToast('Organización actualizada', 'success');
    router.refresh();
  };

  return (
    <Section icon={Building2} title="Organización"
      description={isOwner ? 'Datos de tu organización' : 'Solo el owner puede editar estos datos'}>
      <div className="flex flex-col gap-4">
        <Field label="Nombre de la organización">
          {isOwner ? (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className="px-3 py-2 rounded-[8px] text-[14px] outline-none w-full max-w-sm"
              style={inputStyle}
            />
          ) : (
            <span className="text-[14px]" style={{ color: 'var(--text-primary)' }}>{org.name}</span>
          )}
        </Field>

        <div className="flex flex-wrap gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Plan</span>
            <span
              className="inline-flex w-fit items-center text-[12px] font-semibold px-2 py-0.5 rounded-[4px]"
              style={{ background: 'var(--accent-subtle)', color: 'var(--accent-text)' }}
            >
              {PLAN_LABEL[org.plan]}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Miembros</span>
            <span className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: 'var(--text-primary)' }}>
              <Users size={13} style={{ color: 'var(--text-tertiary)' }} /> {org.memberCount}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>Creada</span>
            <span className="text-[13px]" style={{ color: 'var(--text-primary)' }}>{fmtDate(org.createdAt)}</span>
          </div>
        </div>

        {isOwner && (
          <div>
            <button
              onClick={save}
              disabled={!dirty || saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'var(--accent)', color: '#fff' }}
            >
              {saving ? <><Loader2 size={14} className="animate-spin" /> Guardando…</> : <><Check size={14} /> Guardar cambios</>}
            </button>
          </div>
        )}
      </div>
    </Section>
  );
}

// ─── Security section ──────────────────────────────────────────────────────────

function SecuritySection() {
  const { addToast } = useToastStore();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);

  const valid = pw.length >= 8 && pw === pw2;
  const mismatch = pw2.length > 0 && pw !== pw2;

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) { addToast(error.message, 'error'); return; }
    setPw(''); setPw2('');
    addToast('Contraseña actualizada', 'success');
  };

  return (
    <Section icon={Lock} title="Seguridad" description="Cambia tu contraseña de acceso">
      <div className="flex flex-col gap-4 max-w-sm">
        <Field label="Nueva contraseña">
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              className="px-3 py-2 pr-10 rounded-[8px] text-[14px] outline-none w-full"
              style={inputStyle}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1"
              style={{ color: 'var(--text-tertiary)' }}
            >
              {show ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </Field>

        <Field label="Confirmar contraseña">
          <input
            type={show ? 'text' : 'password'}
            value={pw2}
            onChange={(e) => setPw2(e.target.value)}
            placeholder="Repite la contraseña"
            className="px-3 py-2 rounded-[8px] text-[14px] outline-none w-full"
            style={{
              ...inputStyle,
              borderColor: mismatch ? 'var(--error)' : 'var(--border)',
            }}
          />
          {mismatch && <span className="text-[12px]" style={{ color: 'var(--error)' }}>Las contraseñas no coinciden</span>}
        </Field>

        <div>
          <button
            onClick={save}
            disabled={!valid || saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {saving ? <><Loader2 size={14} className="animate-spin" /> Actualizando…</> : <><Lock size={14} /> Cambiar contraseña</>}
          </button>
        </div>
      </div>
    </Section>
  );
}

// ─── Account section ─────────────────────────────────────────────────────────

function AccountSection() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const logout = async () => {
    setLoading(true);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <Section icon={LogOut} title="Cuenta" description="Cerrar tu sesión en este dispositivo">
      <button
        onClick={logout}
        disabled={loading}
        className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-[13px] font-medium"
        style={{ border: '1px solid var(--error)', color: 'var(--error)' }}
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
        Cerrar sesión
      </button>
    </Section>
  );
}

// ─── Main ──────────────────────────────────────────────────────────────────────

export function SettingsClient({ profile, organization }: SettingsClientProps) {
  const isOwner = profile.role === 'owner';

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <p className="mono-label mb-0.5" style={{ color: 'var(--accent-text)' }}>Configuración</p>
        <h1 className="text-[24px] sm:text-[28px] font-bold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Configuración
        </h1>
      </div>

      <div className="flex flex-col gap-5">
        <ProfileSection profile={profile} />
        {organization && <OrganizationSection org={organization} isOwner={isOwner} />}
        <SecuritySection />
        <AccountSection />
      </div>
    </div>
  );
}
