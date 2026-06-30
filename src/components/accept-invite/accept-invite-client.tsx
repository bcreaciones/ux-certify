'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Eye, EyeOff, ShieldCheck, AlertCircle, CheckCircle2, Loader2, Clock } from 'lucide-react';

type Step =
  | 'loading'        // Verificando token / sesión
  | 'set-password'   // Formulario crear contraseña
  | 'setting'        // Guardando…
  | 'success'        // Cuenta activada, redirigiendo
  | 'already-active' // Ya activó su cuenta antes
  | 'expired'        // Token expirado
  | 'error';         // Error genérico

/* ─── Layout centrado ─────────────────────────────────── */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
      style={{ background: 'var(--bg-page)' }}>
      {/* Logo */}
      <div className="flex items-center gap-2.5 mb-10">
        <div className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[12px] font-bold text-white"
          style={{ background: 'var(--accent)' }}>UX</div>
        <span className="text-[16px] font-semibold" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          UX Certify
        </span>
      </div>
      {children}
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-[420px] rounded-[16px] p-8"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', boxShadow: '0 8px 32px rgba(0,0,0,0.06)' }}>
      {children}
    </div>
  );
}

/* ─── Password input ──────────────────────────────────── */
function PasswordInput({ value, onChange, placeholder, id, hasError }: {
  value: string; onChange: (v: string) => void;
  placeholder: string; id: string; hasError: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={visible ? 'text' : 'password'} value={value}
        onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        autoComplete="new-password"
        className="w-full px-4 py-3 pr-12 rounded-[8px] text-[14px] outline-none transition-colors"
        style={{ background: 'var(--bg-subtle)', border: `1.5px solid ${hasError ? 'var(--error)' : 'var(--border)'}`, color: 'var(--text-primary)' }} />
      <button type="button" onClick={() => setVisible(!visible)} tabIndex={-1}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
        style={{ color: 'var(--text-tertiary)' }}>
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}

/* ─── Barra de fortaleza ──────────────────────────────── */
function StrengthBar({ password }: { password: string }) {
  if (!password) return null;
  const score = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)].filter(Boolean).length;
  const colors = ['', '#ef4444', '#f59e0b', '#6366f1', '#22c55e'];
  const labels = ['', 'Débil', 'Regular', 'Buena', 'Fuerte'];
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1,2,3,4].map(i => <div key={i} className="flex-1 h-1 rounded-full transition-all"
          style={{ background: i <= score ? colors[score] : 'var(--border)' }} />)}
      </div>
      <p className="text-[11px]" style={{ color: colors[score] }}>{labels[score]}</p>
    </div>
  );
}

/* ─── Estados informativos ────────────────────────────── */
function InfoState({ icon, iconBg, title, body, action }: {
  icon: React.ReactNode; iconBg: string;
  title: string; body: string;
  action?: React.ReactNode;
}) {
  return (
    <Shell>
      <Card>
        <div className="flex flex-col items-center text-center py-2">
          <div className="w-14 h-14 rounded-full flex items-center justify-center mb-5" style={{ background: iconBg }}>
            {icon}
          </div>
          <h1 className="text-[20px] font-bold mb-2" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</h1>
          <p className="text-[14px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>{body}</p>
          {action && <div className="mt-6 w-full">{action}</div>}
        </div>
      </Card>
    </Shell>
  );
}

/* ─── Formulario crear contraseña ─────────────────────── */
function SetPasswordForm({ onSubmit, loading, serverError }: {
  onSubmit: (pw: string) => void; loading: boolean; serverError: string;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({ password: '', confirm: '' });

  const rules = [
    { ok: password.length >= 8,    text: 'Al menos 8 caracteres' },
    { ok: /[A-Z]/.test(password),  text: 'Una letra mayúscula' },
    { ok: /[0-9]/.test(password),  text: 'Un número' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = { password: '', confirm: '' };
    if (password.length < 8)          errs.password = 'Mínimo 8 caracteres';
    else if (!/[A-Z]/.test(password)) errs.password = 'Debe incluir al menos una mayúscula';
    else if (!/[0-9]/.test(password)) errs.password = 'Debe incluir al menos un número';
    if (password !== confirm)          errs.confirm = 'Las contraseñas no coinciden';
    setErrors(errs);
    if (errs.password || errs.confirm) return;
    onSubmit(password);
  };

  return (
    <Shell>
      <Card>
        {/* Icon */}
        <div className="w-12 h-12 rounded-[12px] flex items-center justify-center mb-5"
          style={{ background: 'var(--accent-subtle)' }}>
          <ShieldCheck size={22} style={{ color: 'var(--accent-text)' }} />
        </div>

        <h1 className="text-[22px] font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Crea tu contraseña
        </h1>
        <p className="text-[14px] mb-6" style={{ color: 'var(--text-secondary)' }}>
          Elige una contraseña para activar tu acceso a UX Certify.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Nueva contraseña */}
          <div>
            <label htmlFor="password" className="block text-[12px] font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}>Nueva contraseña</label>
            <PasswordInput id="password" value={password} onChange={setPassword}
              placeholder="Mínimo 8 caracteres" hasError={!!errors.password} />
            <StrengthBar password={password} />
            {errors.password && (
              <p className="text-[12px] mt-1.5 flex items-center gap-1" style={{ color: 'var(--error)' }}>
                <AlertCircle size={12} /> {errors.password}
              </p>
            )}
          </div>

          {/* Confirmar */}
          <div>
            <label htmlFor="confirm" className="block text-[12px] font-medium mb-1.5"
              style={{ color: 'var(--text-secondary)' }}>Confirmar contraseña</label>
            <PasswordInput id="confirm" value={confirm} onChange={setConfirm}
              placeholder="Repite tu contraseña" hasError={!!errors.confirm} />
            {errors.confirm && (
              <p className="text-[12px] mt-1.5 flex items-center gap-1" style={{ color: 'var(--error)' }}>
                <AlertCircle size={12} /> {errors.confirm}
              </p>
            )}
          </div>

          {/* Checklist */}
          <ul className="flex flex-col gap-1">
            {rules.map(({ ok, text }) => (
              <li key={text} className="flex items-center gap-1.5 text-[12px]"
                style={{ color: ok && password ? 'var(--success)' : 'var(--text-tertiary)' }}>
                <span>{ok && password ? '✓' : '○'}</span> {text}
              </li>
            ))}
          </ul>

          {/* Error del servidor */}
          {serverError && (
            <div className="flex items-start gap-2 p-3 rounded-[8px] text-[13px]"
              style={{ background: 'var(--error-bg)', color: 'var(--error)' }}>
              <AlertCircle size={15} className="flex-shrink-0 mt-0.5" />
              {serverError}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-[8px] text-[14px] font-semibold flex items-center justify-center gap-2 mt-1"
            style={{ background: 'var(--accent)', color: '#fff', opacity: loading ? 0.7 : 1 }}>
            {loading
              ? <><Loader2 size={16} className="animate-spin" /> Activando cuenta…</>
              : 'Activar mi cuenta'}
          </button>
        </form>
      </Card>
    </Shell>
  );
}

/* ─── Componente principal ────────────────────────────── */
export function AcceptInviteClient() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('loading');
  const [serverError, setServerError] = useState('');
  const [firstName, setFirstName] = useState('');

  useEffect(() => {
    const init = async () => {
      const supabase = createClient();

      // ── 1. Detectar token en URL hash (implicit flow de Supabase) ──
      const hash = window.location.hash;
      if (hash && hash.includes('access_token=')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const accessToken  = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const tokenType    = params.get('type'); // 'invite' para nuevos usuarios

        // Limpiar el hash de la URL (no mostrar tokens sensibles)
        window.history.replaceState({}, '', window.location.pathname);

        if (!accessToken || !refreshToken) {
          setStep('error');
          return;
        }

        // Establecer sesión con los tokens del hash
        const { data: { session }, error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError || !session?.user) {
          setStep('expired');
          return;
        }

        // Verificar estado del perfil
        const { data: profile } = await supabase
          .from('profiles')
          .select('status, full_name, role')
          .eq('id', session.user.id)
          .single();

        if (profile?.status === 'active') {
          // Ya activó → redirigir directo
          const dest = profile.role === 'viewer' ? '/review' : '/dashboard';
          router.replace(dest);
          return;
        }

        // Status 'invited' → mostrar formulario de contraseña
        setFirstName(profile?.full_name?.split(' ')[0] ?? '');
        setStep('set-password');
        return;
      }

      // ── 2. Detectar error en URL hash (link expirado) ──
      if (hash && hash.includes('error=')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const desc = params.get('error_description') ?? '';
        window.history.replaceState({}, '', window.location.pathname);
        setStep(desc.toLowerCase().includes('expired') ? 'expired' : 'error');
        return;
      }

      // ── 3. Detectar error en query params ──
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('error')) {
        const desc = urlParams.get('error_description') ?? '';
        setStep(desc.toLowerCase().includes('expired') ? 'expired' : 'error');
        return;
      }

      // ── 4. Sin token en URL: revisar si tiene sesión activa ──
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        // No hay sesión — llegó sin el link
        setStep('error');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('status, full_name, role')
        .eq('id', session.user.id)
        .single();

      if (profile?.status === 'invited') {
        setFirstName(profile?.full_name?.split(' ')[0] ?? '');
        setStep('set-password');
      } else {
        setStep('already-active');
      }
    };

    init();
  }, [router]);

  const handleSetPassword = async (password: string) => {
    setStep('setting');
    setServerError('');

    const supabase = createClient();

    // Guardar nueva contraseña (usuario ya está autenticado)
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setServerError('No se pudo guardar la contraseña. Intenta nuevamente.');
      setStep('set-password');
      return;
    }

    // Activar perfil y obtener rol
    const res = await fetch('/api/auth/activate', { method: 'POST' });
    if (!res.ok) {
      setServerError('Error al activar la cuenta. Contacta al administrador.');
      setStep('set-password');
      return;
    }

    setStep('success');
    setTimeout(() => router.push('/review?welcome=1'), 2000);
  };

  /* ── Render por estado ── */
  if (step === 'loading') {
    return (
      <Shell>
        <Card>
          <div className="flex flex-col items-center py-8">
            <Loader2 size={32} className="animate-spin mb-4" style={{ color: 'var(--accent)' }} />
            <p className="text-[15px] font-medium" style={{ color: 'var(--text-primary)' }}>Verificando invitación…</p>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-secondary)' }}>Solo tomará un momento.</p>
          </div>
        </Card>
      </Shell>
    );
  }

  if (step === 'expired') {
    return (
      <InfoState
        iconBg="var(--warning-bg)"
        icon={<Clock size={24} style={{ color: 'var(--warning)' }} />}
        title="Este link expiró"
        body="Los links de invitación son válidos por 24 horas. Pídele al administrador de tu organización que te reenvíe la invitación."
        action={
          <p className="text-[13px] text-center" style={{ color: 'var(--text-secondary)' }}>
            ¿Ya tienes cuenta?{' '}
            <a href="/login" style={{ color: 'var(--accent-text)' }}>Inicia sesión aquí</a>
          </p>
        }
      />
    );
  }

  if (step === 'error') {
    return (
      <InfoState
        iconBg="var(--error-bg)"
        icon={<AlertCircle size={24} style={{ color: 'var(--error)' }} />}
        title="Link no válido"
        body="Este link ya fue utilizado o no es válido. Usa el link más reciente de tu correo o pide una nueva invitación."
        action={
          <a href="/login"
            className="w-full flex items-center justify-center py-2.5 rounded-[8px] text-[14px] font-medium"
            style={{ border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
            Ir al inicio de sesión
          </a>
        }
      />
    );
  }

  if (step === 'already-active') {
    return (
      <InfoState
        iconBg="var(--success-bg)"
        icon={<CheckCircle2 size={24} style={{ color: 'var(--success)' }} />}
        title="Tu cuenta ya está activa"
        body="Ya activaste tu cuenta anteriormente. Puedes entrar directamente a tu portal de revisión."
        action={
          <a href="/review"
            className="w-full flex items-center justify-center py-2.5 rounded-[8px] text-[14px] font-medium"
            style={{ background: 'var(--accent)', color: '#fff' }}>
            Entrar al portal
          </a>
        }
      />
    );
  }

  if (step === 'success') {
    return (
      <Shell>
        <Card>
          <div className="flex flex-col items-center text-center py-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-5"
              style={{ background: 'var(--success-bg)' }}>
              <CheckCircle2 size={24} style={{ color: 'var(--success)' }} />
            </div>
            <h1 className="text-[20px] font-bold mb-2" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
              {firstName ? `¡Bienvenido, ${firstName}!` : '¡Cuenta activada!'}
            </h1>
            <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
              Tu contraseña fue creada. Entrando a tu portal…
            </p>
            <div className="mt-5 flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
              <Loader2 size={15} className="animate-spin" />
              <span className="text-[13px]">Redirigiendo…</span>
            </div>
          </div>
        </Card>
      </Shell>
    );
  }

  return (
    <SetPasswordForm
      onSubmit={handleSetPassword}
      loading={step === 'setting'}
      serverError={serverError}
    />
  );
}
