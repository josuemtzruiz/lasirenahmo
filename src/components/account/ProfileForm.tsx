'use client';

import type { FormEvent } from 'react';
import { toast } from 'sonner';
import ErrorText from '@/components/ui/ErrorText';
import PhoneInput from '@/components/ui/PhoneInput';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types';

export default function ProfileForm({ profile }: { profile: Pick<Profile, 'id' | 'full_name' | 'phone' | 'email'> }) {
  const { busy, error, run } = useAction();

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(async () => {
      await supabase.from('profiles').update({
        full_name: String(form.get('name')).trim(), phone: String(form.get('phone')).replace(/\D/g, '') || null,
      }).eq('id', profile.id).throwOnError();
      toast.success('Tus datos quedaron guardados.');
    });
  };

  return (
    <form onSubmit={save} className="card max-w-lg space-y-5 p-6">
      <div>
        <label htmlFor="profile-name" className="label">Nombre</label>
        <input id="profile-name" name="name" required minLength={2} maxLength={100} autoComplete="name" defaultValue={profile.full_name ?? ''} className="field" />
      </div>
      <div>
        <label htmlFor="profile-phone" className="label">WhatsApp</label>
        <PhoneInput id="profile-phone" name="phone" defaultValue={profile.phone ?? ''} />
      </div>
      <div><p className="label">Correo</p><p>{profile.email}</p></div>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Guardando…' : 'Guardar'}</button>
    </form>
  );
}
