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

const schema = z.object({
  email: z.string().min(1, 'El email es requerido').email('Formato de email inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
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
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });
    setLoading(false);

    if (!error) {
      router.push('/dashboard');
      router.refresh();
      return;
    }

    if (error.message.includes('Invalid login credentials')) {
      toast('Email o contraseña incorrectos', 'error');
    } else if (error.message.includes('Email not confirmed')) {
      toast('Confirma tu email antes de ingresar', 'warning');
    } else {
      toast('Error del servidor. Intenta nuevamente.', 'error');
    }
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
          Bienvenido de vuelta
        </h1>
        <p className="text-[14px]" style={{ color: 'var(--text-secondary)' }}>
          Ingresa tu email y contraseña para continuar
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
          {...register('email', { onChange: () => clearErrors('email') })}
        />

        <Input
          id="password"
          type="password"
          label="Contraseña"
          placeholder="••••••••"
          autoComplete="current-password"
          disabled={loading}
          error={errors.password?.message}
          {...register('password', { onChange: () => clearErrors('password') })}
        />

        <Button type="submit" size="lg" loading={loading} className="w-full mt-2">
          Ingresar
        </Button>
      </form>

      <div className="flex justify-between mt-4">
        <Link
          href="/forgot-password"
          className="text-[13px] transition-colors"
          style={{ color: 'var(--text-secondary)' }}
          onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-secondary)')}
        >
          ¿Olvidaste tu contraseña?
        </Link>
        <Link href="/signup" className="text-[13px] font-medium" style={{ color: 'var(--accent)' }}>
          Crear cuenta
        </Link>
      </div>
    </div>
  );
}
