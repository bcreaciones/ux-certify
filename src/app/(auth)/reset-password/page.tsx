'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/stores/toast';
import { Loader2, AlertCircle } from 'lucide-react';

const schema = z
  .object({
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;
type SessionState = 'checking' | 'ready' | 'invalid';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  // The recovery link must establish a session before we can update the password.
  // Supports both PKCE (?code=) and implicit (#access_token…&type=recovery) flows.
  const [sessionState, setSessionState] = useState<SessionState>('checking');

  useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    // The implicit flow fires PASSWORD_RECOVERY once the browser client parses
    // the URL hash; PKCE arrives as ?code= which we exchange explicitly.
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') setSessionState('ready');
    });

    (async () => {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        const hasError = url.searchParams.get('error') || url.hash.includes('error');

        if (hasError) { if (mounted) setSessionState('invalid'); return; }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (mounted) setSessionState(error ? 'invalid' : 'ready');
          return;
        }

        // Implicit flow or already-established session
        const { data: { session } } = await supabase.auth.getSession();
        if (mounted && session) setSessionState('ready');
        else if (mounted) {
          // Give onAuthStateChange a brief window to fire for hash-based links
          setTimeout(async () => {
            const { data: { session: s } } = await supabase.auth.getSession();
            if (mounted) setSessionState(s ? 'ready' : 'invalid');
          }, 1200);
        }
      } catch {
        if (mounted) setSessionState('invalid');
      }
    })();

    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
    clearErrors,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: data.password });
    setLoading(false);

    if (!error) {
      toast('Contraseña actualizada. Ingresa con tu nueva contraseña.', 'success', 4000);
      await supabase.auth.signOut();
      router.push('/login');
      return;
    }

    if (error.message.includes('expired') || error.message.includes('invalid') || error.message.includes('session')) {
      toast('El enlace es inválido o expiró. Solicita uno nuevo.', 'error');
      setSessionState('invalid');
    } else {
      toast('No se pudo actualizar la contraseña. Intenta nuevamente.', 'error');
    }
  };

  // ── Checking the recovery link ──────────────────────────────────────────────
  if (sessionState === 'checking') {
    return (
      <div
        className="w-full rounded-[12px] p-8 flex flex-col items-center justify-center gap-3"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)', maxWidth: '400px', minHeight: 200 }}
      >
        <Loader2 size={24} className="animate-spin" style={{ color: 'var(--accent)' }} />
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>Verificando el enlace…</p>
      </div>
    );
  }

  // ── Invalid / expired link ────────────────────────────────────────────────
  if (sessionState === 'invalid') {
    return (
      <div
        className="w-full rounded-[12px] p-8 text-center"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', boxShadow: 'var(--shadow-md)', maxWidth: '400px' }}
      >
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--error-bg)', color: 'var(--error)' }}>
          <AlertCircle size={24} />
        </div>
        <h1 className="text-[22px] font-bold mb-2" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Enlace inválido o expirado
        </h1>
        <p className="text-[14px] mb-6" style={{ color: 'var(--text-secondary)' }}>
          El enlace de recuperación no es válido o ya venció. Solicita uno nuevo.
        </p>
        <Link href="/forgot-password">
          <Button size="md" className="w-full">Solicitar nuevo enlace</Button>
        </Link>
      </div>
    );
  }

  return (
    <div
      className="w-full rounded-[12px] p-8"
      style={{
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)',
        boxShadow: 'var(--shadow-md)',
        maxWidth: '400px',
      }}
    >
      <div className="mb-6">
        <h1 className="text-[24px] font-bold mb-1" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Nueva contraseña
        </h1>
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          Tu contraseña debe tener al menos 8 caracteres.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Input
          id="password"
          type="password"
          label="Nueva contraseña"
          placeholder="••••••••"
          autoComplete="new-password"
          disabled={loading}
          hint="Mín. 8 caracteres"
          error={errors.password?.message}
          {...register('password', { onChange: () => clearErrors('password') })}
        />

        <Input
          id="confirmPassword"
          type="password"
          label="Confirmar contraseña"
          placeholder="••••••••"
          autoComplete="new-password"
          disabled={loading}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', { onChange: () => clearErrors('confirmPassword') })}
        />

        <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
          Actualizar contraseña
        </Button>
      </form>

      <div className="mt-4 text-center">
        <Link href="/login" className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          Volver al login
        </Link>
      </div>
    </div>
  );
}
