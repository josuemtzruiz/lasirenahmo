'use client';

import Loading from '@/components/ui/Loading';
import { addDays, format, parseISO } from 'date-fns';
import { formatDay, formatPrice, studioNow, studioToday } from '@/lib/dates';
import { isOpen } from '@/lib/status';
import type { Appointment } from '@/types';
import AppointmentRow from './AppointmentRow';
import { useAppointments, useStaff } from './queries';

/** Hoy y los próximos 7 días. */
export default function AgendaTab({ onOpen }: { onOpen: (a: Appointment) => void }) {
  const { data: appointments, isPending } = useAppointments();
  const { data: staff = [] } = useStaff();
  if (isPending) return <Loading />;

  const all = appointments ?? [];
  const today = studioToday();
  const now = studioNow();
  const limit = format(addDays(parseISO(today), 8), 'yyyy-MM-dd');
  const upcoming = all.filter(a => a.starts_at >= today && a.starts_at < limit && a.status !== 'cancelled');
  const days = [...new Set([today, ...upcoming.map(a => a.starts_at.slice(0, 10))])];
  // Ya pasaron y nadie dijo si vino: sin esto no cuentan los ingresos ni se puede calificar.
  const unclosed = all.filter(a => isOpen(a.status) && a.ends_at < now);
  const monthTotal = all.filter(a => a.status === 'completed' && a.starts_at.startsWith(today.slice(0, 7))).reduce((sum, a) => sum + Number(a.price_at_booking ?? 0), 0);

  const list = (items: Appointment[], showDate?: boolean) => (
    <ul className="card divide-y overflow-hidden">
      {items.map(a => <AppointmentRow key={a.id} appointment={a} showDate={showDate} onOpen={() => onOpen(a)}
        staffName={staff.length > 1 ? staff.find(s => s.id === a.staff_id)?.full_name : null} />)}
    </ul>
  );

  return (
    <div className="space-y-8">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          ['Citas de hoy', upcoming.filter(a => a.starts_at.startsWith(today)).length],
          ['Por confirmar', upcoming.filter(a => a.status === 'pending' && a.starts_at > now).length],
          ['Realizado este mes', formatPrice(monthTotal)],
        ].map(([label, value]) => (
          <div key={label} className="card flex flex-col-reverse justify-end p-5 last:col-span-2 sm:last:col-span-1"><dt className="text-muted-foreground">{label}</dt><dd className="text-3xl font-bold">{value}</dd></div>
        ))}
      </dl>
      {unclosed.length > 0 && (
        <section><h2 className="mb-1 text-xl font-bold">Citas por cerrar</h2><p className="mb-3 text-muted-foreground">Ya pasaron. Márcalas como realizadas o como que no asistió.</p>{list(unclosed, true)}</section>
      )}
      {days.map(day => {
        const items = upcoming.filter(a => a.starts_at.startsWith(day) && !unclosed.includes(a));
        return (
          <section key={day}>
            <h2 className="mb-3 text-xl font-bold first-letter:uppercase">{day === today ? `Hoy, ${formatDay(day)}` : formatDay(day)}</h2>
            {items.length > 0 ? list(items) : <p className="card p-6 text-muted-foreground">No hay más citas para hoy.</p>}
          </section>
        );
      })}
    </div>
  );
}
