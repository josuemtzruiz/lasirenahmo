'use client';

import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import SiteHeader from '@/components/layout/SiteHeader';
import ErrorText from '@/components/ui/ErrorText';
import PasswordInput from '@/components/ui/PasswordInput';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';

/** Destino del correo "olvidé mi contraseña": aquí ya llega con la sesión iniciada. */
export default function NewPasswordPage() {
  const router = useRouter();
  const { busy, error, setError, run } = useAction();

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get('password'));
    run(async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return setError(error.code === 'same_password' ? 'Esa ya era tu contraseña. Elige otra.' : 'El enlace venció. Pide uno nuevo desde "Olvidé mi contraseña".');
      toast.success('Tu contraseña nueva quedó guardada.');
      router.push('/perfil');
    });
  };

  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto max-w-md px-4 py-16">
        <h1 className="mb-6 text-3xl font-bold">Nueva contraseña</h1>
        <form onSubmit={save} className="card space-y-4 p-6">
          <div>
            <label htmlFor="new-password" className="label">Contraseña</label>
            <PasswordInput id="new-password" name="password" minLength={8} autoComplete="new-password" />
            <p className="hint">Mínimo 8 caracteres.</p>
          </div>
          <ErrorText>{error}</ErrorText>
          <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Guardando…' : 'Guardar'}</button>
        </form>
      </main>
    </>
  );
}
