'use client';

import type { FormEvent } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import LoginForm from '@/components/account/LoginForm';
import ErrorText from '@/components/ui/ErrorText';
import Loading from '@/components/ui/Loading';
import PhoneInput from '@/components/ui/PhoneInput';
import { useAction } from '@/hooks/useAction';
import { useUser } from '@/hooks/useUser';
import { supabase } from '@/lib/supabase';

export default function ConfirmStep({ onBook }: { onBook: (phone: string, notes: string) => Promise<void> }) {
  const user = useUser();
  const { busy, error, run } = useAction();
  const { data: profile, isPending } = useQuery({
    queryKey: ['my-profile', user?.id],
    queryFn: async () => (await supabase.from('profiles').select('full_name, phone').eq('id', user!.id).single().throwOnError()).data,
    enabled: !!user,
  });

  if (user === null) {
    return (
      <div className="card mx-auto max-w-lg p-6">
        <p className="mb-6">Entra o crea tu cuenta para apartar tu lugar. <strong>Lo que elegiste sigue aquí.</strong></p>
        <LoginForm next="/#reservar" />
      </div>
    );
  }
  if (!user || isPending) return <Loading />;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name')).trim();
    run(async () => {
      if (name !== profile?.full_name) await supabase.from('profiles').update({ full_name: name }).eq('id', user.id).throwOnError();
      await onBook(String(form.get('phone')), String(form.get('notes')).trim());
    });
  };

  return (
    <form onSubmit={submit} className="card mx-auto max-w-lg space-y-5 p-6">
      <div>
        <label htmlFor="book-name" className="label">Tu nombre</label>
        <input id="book-name" name="name" required minLength={2} maxLength={100} autoComplete="name" defaultValue={profile?.full_name ?? ''} className="field" />
      </div>
      <div>
        <label htmlFor="book-phone" className="label">WhatsApp</label>
        <PhoneInput id="book-phone" name="phone" required defaultValue={profile?.phone ?? ''} aria-describedby="book-phone-hint" />
        <p id="book-phone-hint" className="hint">10 dígitos. Solo lo usamos para tu cita.</p>
      </div>
      <div>
        <label htmlFor="book-notes" className="label">¿Algo que debamos cuidar? <span className="font-normal">(opcional)</span></label>
        <textarea id="book-notes" name="notes" rows={3} maxLength={500} aria-describedby="book-notes-hint" className="field" />
        <p id="book-notes-hint" className="hint">
          Por ejemplo: alergias, ojos sensibles, lentes de contacto, embarazo o si necesitas apoyo para moverte. Si lo escribes, aceptas que lo usemos únicamente para atenderte.
        </p>
      </div>
      <p className="rounded-xl bg-blush p-4">Pagas en el estudio. Puedes cambiar o cancelar en línea hasta <strong>24 horas antes</strong>.</p>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Apartando tu lugar…' : 'Reservar mi cita'}</button>
      <p className="text-center text-sm text-muted-foreground">
        Al reservar aceptas los <Link href="/terms" target="_blank" className="link">Términos</Link> y el <Link href="/privacy" target="_blank" className="link">Aviso de privacidad</Link>.
      </p>
    </form>
  );
}
