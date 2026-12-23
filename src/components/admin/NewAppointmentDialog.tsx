'use client';

import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import PhoneInput from '@/components/ui/PhoneInput';
import { useAction } from '@/hooks/useAction';
import { totals } from '@/lib/booking';
import { formatDuration, formatPrice, studioToday } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Appointment, Profile } from '@/types';
import { useServices, useStaff } from './queries';

/** Agendar a mano: teléfono, Instagram, mostrador, o la próxima visita de `from`. */
export default function NewAppointmentDialog({ me, from, onClose }: { me: Profile; from?: Appointment; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { data: services = [] } = useServices();
  const { data: staff = [] } = useStaff();
  const { busy, error, run } = useAction();
  const [pickedStaff, setStaffId] = useState<string | null>(from?.staff_id ?? (me.role === 'staff' ? me.id : null));
  const [serviceIds, setServiceIds] = useState<string[]>(from?.appointment_services.flatMap(s => s.service_id ?? []) ?? []);

  const working = staff.filter(s => services.some(x => x.staff_services.some(y => y.staff_id === s.id)));
  const staffId = pickedStaff ?? working[0]?.id ?? '';
  const available = services.filter(s => s.is_active && s.staff_services.some(x => x.staff_id === staffId));
  const chosen = available.filter(s => serviceIds.includes(s.id));
  const { price, minutes } = totals(chosen);

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    run(async () => {
      if (chosen.length === 0) throw { code: 'P0001', message: 'Elige al menos un servicio.' };
      await supabase.rpc('staff_book_appointment', {
        p_service_ids: chosen.map(s => s.id), p_staff_id: staffId, p_date: form.get('date'), p_time: form.get('time'),
        p_name: form.get('name'), p_phone: form.get('phone'), p_email: from?.customer_email ?? null, p_user_id: from?.user_id ?? null, p_notes: form.get('notes'),
      }).throwOnError();
      toast.success('Cita agendada.');
      queryClient.invalidateQueries({ queryKey: ['admin', 'appointments'] });
      onClose();
    });
  };

  return (
    <Modal title={from ? 'Próxima visita' : 'Nueva cita'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="new-name" className="label">Clienta</label><input id="new-name" name="name" required minLength={2} defaultValue={from?.customer_name} className="field" /></div>
          <div><label htmlFor="new-phone" className="label">WhatsApp</label><PhoneInput id="new-phone" name="phone" defaultValue={from?.customer_phone} /></div>
        </div>
        {me.role === 'admin' && (
          <div><label htmlFor="new-staff" className="label">Profesional</label>
            <select id="new-staff" value={staffId} onChange={e => setStaffId(e.target.value)} className="field">{working.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></div>
        )}
        <fieldset>
          <legend className="label">Servicios</legend>
          {available.length === 0 && <p>Esta profesional no tiene servicios asignados.</p>}
          <div className="flex flex-wrap gap-2">
            {available.map(s => (
              <button key={s.id} type="button" aria-pressed={serviceIds.includes(s.id)} className="chip"
                onClick={() => setServiceIds(ids => ids.includes(s.id) ? ids.filter(x => x !== s.id) : [...ids, s.id])}>{s.name}</button>
            ))}
          </div>
          {chosen.length > 0 && <p className="hint">{formatDuration(minutes)} · {formatPrice(price)}</p>}
        </fieldset>
        <div className="grid grid-cols-2 gap-4">
          <div><label htmlFor="new-date" className="label">Fecha</label><input id="new-date" name="date" type="date" required min={studioToday()} className="field" /></div>
          <div><label htmlFor="new-time" className="label">Hora</label><input id="new-time" name="time" type="time" required step={300} defaultValue={from?.starts_at.slice(11, 16)} className="field" /></div>
        </div>
        <div><label htmlFor="new-notes" className="label">Notas <span className="font-normal">(opcional)</span></label><textarea id="new-notes" name="notes" rows={2} maxLength={500} className="field" /></div>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Guardando…' : 'Agendar'}</button>
      </form>
    </Modal>
  );
}
