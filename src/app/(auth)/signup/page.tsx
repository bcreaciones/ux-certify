'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/stores/toast';

const schema = z
  .object({
    fullName: z.string().min(2, 'El nombre es requerido'),
    companyName: z.string().min(2, 'El nombre de la empresa es requerido'),
    email: z.string().min(1, 'El email es requerido').email('Formato de email inválido'),
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    clearErrors,
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    const supabase = createClient();

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: { data: { full_name: data.fullName } },
    });

    if (authError) {
      setLoading(false);
      if (authError.message.toLowerCase().includes('already registered')) {
        toast('Este email ya está en uso. Ingresa con tu cuenta.', 'warning');
      } else {
        toast('No se pudo crear la cuenta. Intenta nuevamente.', 'error');
      }
      return;
    }

    const userId = authData.user?.id;
    if (!userId) {
      setLoading(false);
      toast('No se pudo crear la cuenta. Intenta nuevamente.', 'error');
      return;
    }

    // Crear organización y perfil via API route (usa service role para saltarse RLS)
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        fullName: data.fullName,
        companyName: data.companyName,
      }),
    });

    setLoading(false);

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      toast(`Error al crear perfil: ${body.error ?? res.status}`, 'error');
      return;
    }

    router.push('/onboarding');
  };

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
        <h1
          className="text-[24px] font-bold mb-1"
          style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
        >
          Crea tu cuenta
        </h1>
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          Crearás una organización e invitarás a tu equipo a continuación
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <Input
          id="fullName"
          label="Nombre completo"
          placeholder="Juan Pérez"
          autoComplete="name"
          disabled={loading}
          error={errors.fullName?.message}
          {...register('fullName', { onChange: () => clearErrors('fullName') })}
        />

        <Input
          id="companyName"
          label="Nombre de la empresa"
          placeholder="Acme Diseño S.A."
          autoComplete="organization"
          disabled={loading}
          error={errors.companyName?.message}
          {...register('companyName', { onChange: () => clearErrors('companyName') })}
        />

        <Input
          id="email"
          type="email"
          label="Email"
          placeholder="tu@empresa.com"
          autoComplete="email"
          disabled={loading}
          error={errors.email?.message}
          {...register('email', { onChange: () => clearErrors('email') })}
        />

        <Input
          id="password"
          type="password"
          label="Contraseña"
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
          Crear cuenta
        </Button>
      </form>

      <p className="text-center mt-4 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-medium" style={{ color: 'var(--accent)' }}>
          Ingresar
        </Link>
      </p>
    </div>
  );
}
