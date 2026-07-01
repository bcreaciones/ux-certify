'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/stores/toast';
import { MailCheck } from 'lucide-react';

const schema = z.object({
  email: z.string().min(1, 'El email es requerido').email('Formato de email inválido'),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const { register, handleSubmit, formState: { errors }, getValues } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const sendReset = async (email: string) => {
    const supabase = createClient();
    // Route through /auth/callback so the recovery `code` is exchanged for a
    // session first; then it forwards to /reset-password to set the new password.
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`,
    });
    return error;
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const error = await sendReset(data.email);
    setLoading(false);
    if (error) {
      toast('No se pudo enviar el enlace. Intenta nuevamente.', 'error');
      return;
    }
    setSentTo(data.email);
  };

  const handleResend = async () => {
    const email = getValues('email') || sentTo;
    if (!email) return;
    setResending(true);
    await sendReset(email);
    setResending(false);
    toast('Enlace de recuperación reenviado', 'success');
  };

  if (sentTo) {
    return (
      <div
        className="w-full rounded-[12px] p-8 text-center"
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-md)',
          maxWidth: '400px',
        }}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{ background: 'var(--accent-subtle)', color: 'var(--accent)' }}
        >
          <MailCheck size={24} />
        </div>
        <h1 className="text-[24px] font-bold mb-2" style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
          Revisa tu email
        </h1>
        <p className="text-[14px] mb-6" style={{ color: 'var(--text-secondary)' }}>
          Enviamos un enlace a <strong style={{ color: 'var(--text-primary)' }}>{sentTo}</strong>. Expira en 1 hora.
        </p>
        <Button variant="secondary" size="md" loading={resending} onClick={handleResend} className="w-full mb-4">
          ¿No llegó? Reenviar enlace
        </Button>
        <Link href="/login" className="text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          Volver al login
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
          Recuperar contraseña
        </h1>
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          Ingresa tu email y te enviaremos un enlace de recuperación.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Input
          id="email"
          type="email"
          label="Email"
          placeholder="tu@empresa.com"
          autoComplete="email"
          disabled={loading}
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
          Enviar enlace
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
