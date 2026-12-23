'use client';

import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { supabase } from '@/lib/supabase';
import { refreshHome } from './actions';
import { useCategories, useStaff, type AdminService } from './queries';
import ServicePhotos from './ServicePhotos';

const NEW_CATEGORY = 'new';

/** Crear o editar un servicio. Al crearlo se queda abierto para subir sus fotos. */
export default function ServiceDialog({ service, onCreated, onClose }: { service?: AdminService; onCreated: (id: string) => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: staff = [] } = useStaff();
  const { busy, error, run } = useAction();
  const [category, setCategory] = useState(service?.category_id ?? '');

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(async () => {
      let categoryId = category;
      if (category === NEW_CATEGORY) {
        const { data } = await supabase.from('service_categories')
          .insert({ name: String(form.get('new-category')).trim(), sort_order: categories.length + 1 }).select('id').single().throwOnError();
        categoryId = data.id;
        setCategory(categoryId);
      }
      const values = {
        name: String(form.get('name')).trim(),
        description: String(form.get('description')).trim() || null,
        price: Number(form.get('price')),
        duration_minutes: Number(form.get('hours')) * 60 + Number(form.get('minutes')),
        category_id: categoryId,
        is_active: form.get('active') === 'on',
      };
      const query = service ? supabase.from('services').update(values).eq('id', service.id) : supabase.from('services').insert(values);
      const { data } = await query.select('id').single().throwOnError();
      await supabase.rpc('set_service_staff', { p_service_id: data.id, p_staff_ids: form.getAll('staff') }).throwOnError();
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['admin'] }), refreshHome()]);
      if (service) { toast.success('Servicio guardado.'); onClose(); }
      else { toast.success('Servicio creado. Ahora agrega sus fotos.'); onCreated(data.id); }
    });
  };

  return (
    <Modal title={service ? service.name : 'Nuevo servicio'} onClose={onClose} wide>
      {service && <ServicePhotos service={service} />}
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="service-name" className="label">Nombre</label><input id="service-name" name="name" required minLength={3} maxLength={100} defaultValue={service?.name} className="field" /></div>
          <div><label htmlFor="service-category" className="label">Categoría</label>
            <select id="service-category" required value={category} onChange={e => setCategory(e.target.value)} className="field">
              <option value="" disabled>Elige una</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              <option value={NEW_CATEGORY}>+ Nueva categoría</option>
            </select></div>
        </div>
        {category === NEW_CATEGORY && (
          <div><label htmlFor="service-new-category" className="label">Nombre de la categoría nueva</label><input id="service-new-category" name="new-category" required minLength={2} maxLength={60} className="field" /></div>
        )}
        <div><label htmlFor="service-description" className="label">Descripción</label>
          <textarea id="service-description" name="description" rows={4} maxLength={1000} defaultValue={service?.description ?? ''} placeholder="Qué incluye, cuánto dura el resultado, para quién es ideal…" className="field" /></div>
        <div className="grid grid-cols-3 gap-4">
          <div><label htmlFor="service-price" className="label">Precio ($)</label><input id="service-price" name="price" type="number" required min={1} max={99999} step="0.01" defaultValue={service?.price} className="field" /></div>
          <div><label htmlFor="service-hours" className="label">Horas</label><input id="service-hours" name="hours" type="number" required min={0} max={11} defaultValue={service ? Math.floor(service.duration_minutes / 60) : 1} className="field" /></div>
          <div><label htmlFor="service-minutes" className="label">Minutos</label>
            <select id="service-minutes" name="minutes" defaultValue={service ? service.duration_minutes % 60 : 0} className="field">{[...new Set([0, 15, 30, 45, (service?.duration_minutes ?? 0) % 60])].map(m => <option key={m}>{m}</option>)}</select></div>
        </div>
        <fieldset>
          <legend className="label">Profesionales que lo hacen</legend>
          <div className="flex flex-wrap gap-x-6">
            {staff.map(p => (
              <label key={p.id} className="flex min-h-11 cursor-pointer items-center gap-2.5">
                <input type="checkbox" name="staff" value={p.id} defaultChecked={service?.staff_services.some(x => x.staff_id === p.id)} className="h-5 w-5 accent-primary" /> {p.full_name ?? p.email}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
          <input type="checkbox" name="active" defaultChecked={service?.is_active ?? true} className="h-5 w-5 accent-primary" /> <span><strong>Visible en la página.</strong> Quítalo para archivarlo; las citas ya hechas no cambian.</span>
        </label>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Guardando…' : service ? 'Guardar' : 'Crear y agregar fotos'}</button>
      </form>
    </Modal>
  );
}
