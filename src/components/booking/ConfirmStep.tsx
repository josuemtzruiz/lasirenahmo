'use client';

import type { FormEvent } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { MessageCircleHeart } from 'lucide-react';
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
      <div>
        <h3 className="mb-5 text-3xl">Entra para apartarla</h3>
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
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="book-name" className="label">Tu nombre</label>
        <input id="book-name" name="name" required minLength={2} maxLength={100} autoComplete="name" defaultValue={profile?.full_name ?? ''} className="field" />
      </div>
      <div>
        <label htmlFor="book-phone" className="label">WhatsApp</label>
        <PhoneInput id="book-phone" name="phone" required defaultValue={profile?.phone ?? ''} />
      </div>
      <details>
        <summary className="btn-quiet list-none px-0 hover:bg-transparent [&::-webkit-details-marker]:hidden"><MessageCircleHeart size={20} /> Agregar una nota</summary>
        <textarea name="notes" aria-label="Nota para tu cita" rows={3} maxLength={500} placeholder="Alergias, ojos sensibles, embarazo…" className="field mt-2" />
      </details>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy} className="btn-primary min-h-16 w-full text-xl">{busy ? 'Apartando…' : 'Apartar mi lugar'}</button>
      <p className="text-center text-sm text-muted-foreground">
        Pagas en el estudio. Cancela gratis hasta 24 h antes.<br />Al apartar aceptas los <Link href="/terms" target="_blank" className="link">Términos</Link> y el <Link href="/privacy" target="_blank" className="link">Aviso de privacidad</Link>.
      </p>
    </form>
  );
}
