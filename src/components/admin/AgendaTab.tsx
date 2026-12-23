'use client';

import { useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Check, X } from 'lucide-react';
import ErrorText from '@/components/ui/ErrorText';
import Loading from '@/components/ui/Loading';
import { formatDay, formatPrice, studioNow, studioToday } from '@/lib/dates';
import { isOpen } from '@/lib/status';
import type { Appointment } from '@/types';
import AppointmentRow from './AppointmentRow';
import FreeSlots from './FreeSlots';
import type { NewAppointmentStart } from './NewAppointmentDialog';
import { useAppointments, useServices, useSetStatus, useStaff } from './queries';
import WhatsAppButton from './WhatsAppButton';

const DAYS_SHOWN = 21;

/** Un día a la vez: quién viene y qué horas quedan libres. */
export default function AgendaTab({ onOpen, onNew }: { onOpen: (a: Appointment) => void; onNew: (start: NewAppointmentStart) => void }) {
  const today = studioToday();
  const [day, setDay] = useState(today);
  const { data: appointments = [], isPending } = useAppointments();
  const { data: services = [] } = useServices();
  const { data: staff = [] } = useStaff();
  const { busy, error, setStatus } = useSetStatus();
  if (isPending) return <Loading />;

  const now = studioNow();
  const active = appointments.filter(a => a.status !== 'cancelled');
  const strip = Array.from({ length: DAYS_SHOWN }, (_, i) => format(addDays(parseISO(today), i), 'yyyy-MM-dd'));
  const items = active.filter(a => a.starts_at.startsWith(day));
  // Ya pasaron y falta decir si vino.
  const unclosed = active.filter(a => isOpen(a.status) && a.ends_at < now && !a.starts_at.startsWith(day));
  const working = staff.filter(p => services.some(s => s.is_active && s.staff_services.some(x => x.staff_id === p.id)));
  const nameOf = (a: Appointment) => (working.length > 1 ? staff.find(s => s.id === a.staff_id)?.full_name : null);
  const total = items.filter(a => a.status !== 'no_show').reduce((sum, a) => sum + Number(a.price_at_booking ?? 0), 0);

  const row = (a: Appointment, showDate?: boolean) => (
    <AppointmentRow key={a.id} appointment={a} showDate={showDate} staffName={nameOf(a)} onOpen={() => onOpen(a)}>
      {isOpen(a.status) && (a.starts_at <= now ? (
        <>
          <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'no_show')} aria-label={`${a.customer_name} no asistió`} className="btn-icon bg-blush"><X size={20} /></button>
          <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'completed')} aria-label={`${a.customer_name} sí vino`} className="btn-icon bg-primary text-on-primary hover:bg-primary/80"><Check size={20} /></button>
        </>
      ) : <WhatsAppButton appointment={a} compact />)}
    </AppointmentRow>
  );

  return (
    <div className="space-y-8">
      <div className="-mx-4 flex snap-x items-stretch gap-2 overflow-x-auto px-4 pb-2 pt-1 md:mx-0 md:px-1">
        {strip.map(d => {
          const count = active.filter(a => a.starts_at.startsWith(d)).length;
          return (
            <button key={d} type="button" aria-pressed={d === day} onClick={() => setDay(d)}
              className="relative flex h-24 w-16 shrink-0 snap-start flex-col items-center justify-center rounded-3xl bg-card text-sm aria-pressed:bg-primary aria-pressed:text-on-primary">
              <span className="font-bold">{d === today ? 'hoy' : format(parseISO(d), 'EEE', { locale: es })}</span>
              <span className="font-heading text-2xl font-bold leading-tight">{Number(d.slice(8))}</span>
              <span className="h-5">{count > 0 && <>{count}<span className="sr-only"> citas</span></>}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl first-letter:uppercase">{formatDay(day)}</h2>
        <label className="flex items-center gap-2 text-sm font-bold">Ir a <input type="date" value={day} onChange={e => e.target.value && setDay(e.target.value)} className="field w-auto" /></label>
      </div>
      <ErrorText>{error}</ErrorText>
      {items.length > 0 && (
        <section aria-label="Citas del día">
          <ul className="space-y-2">{items.map(a => row(a))}</ul>
          <p className="mt-3 text-right font-bold">{formatPrice(total)}</p>
        </section>
      )}
      {day >= today && working.map(p => (
        <FreeSlots key={p.id} staff={p} services={services} day={day} showName={working.length > 1} onPick={time => onNew({ staffId: p.id, date: day, time })} />
      ))}
      {unclosed.length > 0 && <section><h3 className="mb-3 text-xl">¿Sí vinieron?</h3><ul className="space-y-2">{unclosed.map(a => row(a, true))}</ul></section>}
    </div>
  );
}
