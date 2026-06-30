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
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmPassword: z.string().min(1, 'Confirma tu contraseña'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

export default function ResetPasswordPage() {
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
    const { error } = await supabase.auth.updateUser({ password: data.password });
    setLoading(false);

    if (!error) {
      toast('Contraseña actualizada. Ingresa con tu nueva contraseña.', 'success', 4000);
      router.push('/login');
      return;
    }

    if (error.message.includes('expired') || error.message.includes('invalid')) {
      toast('El enlace es inválido o expiró. Solicita uno nuevo.', 'error');
    } else {
      toast('No se pudo actualizar la contraseña. Intenta nuevamente.', 'error');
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
