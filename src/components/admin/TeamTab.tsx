'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Avatar from '@/components/ui/Avatar';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ErrorText from '@/components/ui/ErrorText';
import Loading from '@/components/ui/Loading';
import Presence from '@/components/ui/Presence';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import { IMAGE_ACCEPT, uploadImage } from '@/lib/upload';
import type { Profile } from '@/types';
import { refreshHome } from './actions';
import { useStaff } from './queries';

export default function TeamTab() {
  const { data: staff = [], isPending } = useStaff();
  if (isPending) return <Loading />;
  return (
    <div className="space-y-6">
      <AddMember />
      {staff.map(member => <MemberCard key={member.id} member={member} />)}
    </div>
  );
}

function AddMember() {
  const queryClient = useQueryClient();
  const { busy, error, run } = useAction();
  const [search, setSearch] = useState('');
  // Fuera los caracteres con significado especial en el filtro de Supabase.
  const term = search.replace(/[%_,()"\\]/g, '').trim();
  const { data: results = [] } = useQuery({
    queryKey: ['admin', 'user-search', term],
    queryFn: async () => (await supabase.from('profiles').select('*').eq('role', 'user').or(`email.ilike."%${term}%",full_name.ilike."%${term}%"`).limit(5).throwOnError()).data as Profile[],
    enabled: term.length >= 3,
  });

  const add = (id: string) => run(async () => {
    await supabase.from('profiles').update({ role: 'staff' }).eq('id', id).throwOnError();
    toast.success('Agregada al equipo. Ahora asígnale servicios y horario.');
    setSearch('');
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin'] }), refreshHome()]);
  });

  return (
    <section className="card p-5">
      <label htmlFor="add-member" className="label">Agregar profesional</label>
      <input id="add-member" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Su nombre o correo" className="field" />
      <p className="hint">Primero tiene que crear su cuenta en la página, como cualquier clienta.</p>
      <ErrorText>{error}</ErrorText>
      {term.length >= 3 && results.length === 0 && <p className="mt-3">Nadie con ese nombre o correo.</p>}
      <ul>
        {results.map(p => (
          <li key={p.id} className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span><strong className="block">{p.full_name ?? 'Sin nombre'}</strong>{p.email}</span>
            <button type="button" disabled={busy} onClick={() => add(p.id)} className="btn-outline">Agregar al equipo</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MemberCard({ member }: { member: Profile }) {
  const queryClient = useQueryClient();
  const { busy, error, run } = useAction();
  const [removing, setRemoving] = useState(false);

  const update = async (values: Partial<Profile>, message: string) => {
    await supabase.from('profiles').update(values).eq('id', member.id).throwOnError();
    toast.success(message);
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin'] }), refreshHome()]);
  };
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(() => update({
      full_name: String(form.get('name')).trim(), specialty: String(form.get('specialty')).trim() || null,
      bio: String(form.get('bio')).trim() || null, is_visible: form.get('visible') === 'on',
    }, 'Perfil guardado.'));
  };
  const changePhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) run(async () => update({ avatar_url: await uploadImage('avatars', file) }, 'Foto actualizada.'));
  };
  const id = (field: string) => `${field}-${member.id}`;

  return (
    <form onSubmit={save} className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar url={member.avatar_url} size={72} />
        <div className="flex-1"><p className="text-lg font-bold">{member.full_name ?? 'Sin nombre'}</p><p className="text-muted-foreground">{member.role === 'admin' ? 'Administradora' : 'Profesional'} · {member.email}</p></div>
        <label className="btn-outline cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-primary">Cambiar foto<input type="file" accept={IMAGE_ACCEPT} onChange={changePhoto} className="sr-only" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor={id('name')} className="label">Nombre público</label><input id={id('name')} name="name" required minLength={2} maxLength={100} defaultValue={member.full_name ?? ''} className="field" /></div>
        <div><label htmlFor={id('specialty')} className="label">Especialidad</label><input id={id('specialty')} name="specialty" maxLength={100} defaultValue={member.specialty ?? ''} className="field" /></div>
      </div>
      <div><label htmlFor={id('bio')} className="label">Presentación</label><textarea id={id('bio')} name="bio" rows={2} maxLength={400} defaultValue={member.bio ?? ''} className="field" /></div>
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5"><input type="checkbox" name="visible" defaultChecked={member.is_visible} className="h-5 w-5 accent-primary" /> Aparece en la página y recibe reservas</label>
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="btn-primary">Guardar</button>
        {member.role === 'staff' && <button type="button" onClick={() => setRemoving(true)} className="btn-danger-quiet">Quitar del equipo</button>}
      </div>
      <Presence>{removing && (
        <ConfirmDialog title="¿Quitar del equipo?" confirmLabel="Sí, quitar" onClose={() => setRemoving(false)} onConfirm={() => update({ role: 'user' }, 'Ya no es parte del equipo.')}>
          <p>{member.full_name} dejará de ver la agenda y de recibir reservas. Sus citas ya agendadas se conservan: revísalas en Citas.</p>
        </ConfirmDialog>
      )}</Presence>
    </form>
  );
}
