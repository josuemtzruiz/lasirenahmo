'use client';

import { useState, type ChangeEvent } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import ServicePhoto from '@/components/booking/ServicePhoto';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import ErrorText from '@/components/ui/ErrorText';
import Presence from '@/components/ui/Presence';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import { IMAGE_ACCEPT, removeImage, uploadImage } from '@/lib/upload';
import type { Service, ServiceImage } from '@/types';
import { refreshHome } from './actions';

/** Galería de un servicio. La primera foto es la portada. Los cambios se guardan al momento. */
export default function ServicePhotos({ service }: { service: Service }) {
  const queryClient = useQueryClient();
  const { busy, error, run } = useAction();
  const [deleting, setDeleting] = useState<ServiceImage | null>(null);
  const photos = service.service_images;

  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['admin', 'services'] }), refreshHome()]);
  const change = (action: () => Promise<unknown>) => run(async () => {
    try { await action(); } finally { await refresh(); }
  });

  const add = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    let order = (photos.at(-1)?.sort_order ?? -1) + 1;
    change(async () => {
      for (const file of files) {
        const url = await uploadImage('services', file);
        await supabase.from('service_images').insert({ service_id: service.id, url, sort_order: order++ }).throwOnError();
      }
    });
  };

  const remove = async (photo: ServiceImage) => {
    await supabase.from('service_images').delete().eq('id', photo.id).throwOnError();
    await removeImage('services', photo.url);
    await refresh();
  };

  const swap = (i: number, j: number) => change(async () => {
    const order = [...photos];
    [order[i], order[j]] = [order[j], order[i]];
    await Promise.all(order.map((p, n) => supabase.from('service_images').update({ sort_order: n }).eq('id', p.id).throwOnError()));
  });

  return (
    <section className="mb-6 border-b pb-6">
      <h3 className="label font-body">Fotos {photos.length > 0 && `(${photos.length})`}</h3>
      <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo.id} className="overflow-hidden rounded-2xl border">
            <div className="relative aspect-square"><ServicePhoto image={photo} sizes="200px" alt={`Foto ${i + 1}`} />{i === 0 && <span className="absolute left-2 top-2 rounded-lg bg-primary px-2 py-0.5 text-sm font-bold text-on-primary">Portada</span>}</div>
            <div className="flex justify-between">
              <button type="button" disabled={busy || i === 0} onClick={() => swap(i, i - 1)} aria-label={`Mover foto ${i + 1} antes`} className="btn-icon"><ArrowLeft size={18} /></button>
              <button type="button" disabled={busy} onClick={() => setDeleting(photo)} aria-label={`Borrar foto ${i + 1}`} className="btn-icon text-danger"><Trash2 size={18} /></button>
              <button type="button" disabled={busy || i === photos.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Mover foto ${i + 1} después`} className="btn-icon"><ArrowRight size={18} /></button>
            </div>
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
      <label className="btn-outline w-full cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-primary">
        <ImagePlus size={18} /> {busy ? 'Guardando…' : 'Agregar fotos'}
        <input type="file" multiple accept={IMAGE_ACCEPT} disabled={busy} onChange={add} className="sr-only" />
      </label>
      <p className="hint">La foto marcada como Portada también sale al abrir la página. Puedes elegir varias. JPG, PNG o WebP de hasta 5 MB. Pide permiso a la clienta si se reconoce su cara.</p>
      <Presence>{deleting && (
        <ConfirmDialog title="¿Borrar esta foto?" confirmLabel="Sí, borrar" onConfirm={() => remove(deleting)} onClose={() => setDeleting(null)}>
          <div className="relative mx-auto h-48 w-48 overflow-hidden rounded-2xl"><ServicePhoto image={deleting} sizes="192px" alt="Foto a borrar" /></div>
        </ConfirmDialog>
      )}</Presence>
    </section>
  );
}
