'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import SlotPicker from '@/components/booking/SlotPicker';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import PhoneInput from '@/components/ui/PhoneInput';
import { useAction } from '@/hooks/useAction';
import { totals } from '@/lib/booking';
import { formatDayShort, formatDuration, formatPrice, formatTime, studioToday } from '@/lib/dates';
import { appointmentMessage } from '@/lib/messages';
import { supabase } from '@/lib/supabase';
import type { Appointment, Profile } from '@/types';
import CopyButton from './CopyButton';
import { useAppointments, useRefreshAgenda, useServices, useStaff } from './queries';
import WhatsAppButton from './WhatsAppButton';

/** Con qué abre: un hueco de la agenda, o la clienta y servicios de una cita anterior. */
export interface NewAppointmentStart { staffId?: string; date?: string; time?: string; from?: Appointment }

type Client = Pick<Appointment, 'customer_name' | 'customer_phone' | 'customer_email' | 'user_id'>;

/** Agendar a quien escribió por chat: servicio, hora, nombre, y el mensaje listo para responderle. */
export default function NewAppointmentDialog({ me, start, onClose }: { me: Profile; start: NewAppointmentStart; onClose: () => void }) {
  const { from } = start;
  const refresh = useRefreshAgenda();
  const { data: services = [] } = useServices();
  const { data: staff = [] } = useStaff();
  const { data: appointments = [] } = useAppointments();
  const { busy, error, run } = useAction();
  const [pickedStaff, setStaffId] = useState(start.staffId ?? from?.staff_id ?? (me.role === 'staff' ? me.id : null));
  const [serviceIds, setServiceIds] = useState<string[]>(from?.appointment_services.flatMap(s => s.service_id ?? []) ?? []);
  const [date, setDate] = useState<string | null>(start.date ?? null);
  const [time, setTime] = useState<string | null>(start.time ?? null);
  const [client, setClient] = useState<Client>(from ?? { customer_name: '', customer_phone: '', customer_email: null, user_id: null });
  const [picks, setPicks] = useState(0);
  const [booked, setBooked] = useState<Appointment | null>(null);

  if (booked) {
    return (
      <Modal title="¡Agendada!" onClose={onClose}>
        <p className="whitespace-pre-line rounded-3xl bg-blush p-5">{appointmentMessage(booked, 'booked')}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <CopyButton text={appointmentMessage(booked, 'booked')} className="btn-primary">Copiar mensaje</CopyButton>
          <WhatsAppButton appointment={booked} kind="booked" />
        </div>
      </Modal>
    );
  }

  const working = staff.filter(s => services.some(x => x.is_active && x.staff_services.some(y => y.staff_id === s.id)));
  const staffId = pickedStaff ?? working[0]?.id ?? '';
  const available = services.filter(s => s.is_active && s.staff_services.some(x => x.staff_id === staffId));
  const chosen = available.filter(s => serviceIds.includes(s.id));
  const { price, minutes } = totals(chosen);

  const query = client.customer_name.trim().toLowerCase();
  const matches = query.length < 2 || client.user_id ? [] : [...new Map(appointments.map(a => [a.user_id ?? `${a.customer_name}${a.customer_phone}`, a])).values()]
    .filter(a => a.customer_name.toLowerCase().includes(query) && !(a.customer_name === client.customer_name && a.customer_phone === client.customer_phone)).slice(0, 4);

  const save = () => run(async () => {
    const { data: id } = await supabase.rpc('staff_book_appointment', {
      p_service_ids: chosen.map(s => s.id), p_staff_id: staffId, p_date: date, p_time: time, p_name: client.customer_name,
      p_phone: client.customer_phone, p_email: client.customer_email, p_user_id: client.user_id,
    }).throwOnError();
    toast.success('Cita agendada.');
    refresh();
    const { data } = await supabase.from('appointments').select('*, appointment_services(*)').eq('id', id).single().throwOnError();
    setBooked(data as unknown as Appointment);
  });

  return (
    <Modal title="Agendar" onClose={onClose} wide>
      <form onSubmit={e => { e.preventDefault(); save(); }} className="space-y-7">
        {me.role === 'admin' && working.length > 1 && (
          <div role="group" aria-label="Profesional" className="flex flex-wrap gap-2">
            {working.map(s => <button key={s.id} type="button" aria-pressed={s.id === staffId} onClick={() => setStaffId(s.id)} className="chip">{s.full_name}</button>)}
          </div>
        )}
        <div role="group" aria-label="Servicios" className="grid grid-cols-2 gap-2">
          {available.map(s => (
            <button key={s.id} type="button" aria-pressed={serviceIds.includes(s.id)} onClick={() => setServiceIds(ids => ids.includes(s.id) ? ids.filter(x => x !== s.id) : [...ids, s.id])}
              className="min-h-16 rounded-2xl bg-blush px-4 py-2 text-left font-bold leading-tight aria-pressed:bg-primary aria-pressed:text-on-primary">
              {s.name}<span className="block text-sm font-normal">{formatPrice(s.price)} · {formatDuration(s.duration_minutes)}</span>
            </button>
          ))}
        </div>

        {chosen.length > 0 && (
          <div>
            <SlotPicker source={{ staffId, serviceIds: chosen.map(s => s.id) }} date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); }} />
            <details className="mt-3">
              <summary className="link inline-flex min-h-11 items-center text-sm">Otra hora</summary>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" aria-label="Fecha" min={studioToday()} value={date ?? ''} onChange={e => setDate(e.target.value || null)} className="field" />
                <input type="time" aria-label="Hora" step={300} value={time?.slice(0, 5) ?? ''} onChange={e => setTime(e.target.value || null)} className="field" />
              </div>
            </details>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <input aria-label="Nombre de la clienta" placeholder="Nombre" required minLength={2} maxLength={100} autoComplete="off" value={client.customer_name}
              onChange={e => setClient(c => ({ ...c, customer_name: e.target.value, user_id: null, customer_email: null }))} className="field" />
            {matches.length > 0 && (
              <ul aria-label="Clientas anteriores" className="mt-2 flex flex-wrap gap-2">
                {matches.map(m => <li key={m.id}><button type="button" onClick={() => { setClient(m); setPicks(picks + 1); }} className="chip">{m.customer_name} {m.customer_phone.slice(-4)}</button></li>)}
              </ul>
            )}
          </div>
          <PhoneInput key={picks} aria-label="WhatsApp (opcional)" defaultValue={client.customer_phone} onValue={phone => setClient(c => ({ ...c, customer_phone: phone }))} placeholder="WhatsApp (opcional)" />
        </div>
        <ErrorText>{error}</ErrorText>
        <button type="submit" disabled={busy || !chosen.length || !date || !time} className="btn-primary min-h-16 w-full text-lg">
          {busy ? 'Agendando…' : !chosen.length ? 'Elige un servicio' : date && time ? `Agendar ${formatDayShort(date)}, ${formatTime(time.length === 5 ? `${time}:00` : time)} · ${formatPrice(price)}` : `Elige la hora (${formatDuration(minutes)})`}
        </button>
      </form>
    </Modal>
  );
}
