'use client';

import { useState } from 'react';
import { CalendarPlus, ChevronDown } from 'lucide-react';
import Loading from '@/components/ui/Loading';
import type { Appointment } from '@/types';
import AppointmentRow from './AppointmentRow';
import type { NewAppointmentStart } from './NewAppointmentDialog';
import { useAppointments } from './queries';

const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Clientas según sus citas del último año. */
export default function ClientsTab({ onOpen, onNew }: { onOpen: (a: Appointment) => void; onNew: (start: NewAppointmentStart) => void }) {
  const { data = [], isPending } = useAppointments();
  const [search, setSearch] = useState('');
  if (isPending) return <Loading />;

  const groups = new Map<string, Appointment[]>();
  for (const a of [...data].reverse()) {
    const key = a.user_id ?? (a.customer_phone || a.customer_name);
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const query = plain(search.trim());
  const clients = [...groups.entries()].filter(([, [last]]) => plain(`${last.customer_name} ${last.customer_phone} ${last.customer_email}`).includes(query));

  return (
    <div className="space-y-3">
      <input type="search" aria-label="Buscar clienta" placeholder="Buscar nombre o teléfono" value={search} onChange={e => setSearch(e.target.value)} className="field mb-3" />
      {clients.length === 0 && <p className="py-10 text-center">Nadie por aquí.</p>}
      {clients.map(([key, visits]) => (
        <details key={key} className="group rounded-3xl bg-card">
          <summary className="flex min-h-18 list-none items-center gap-4 px-5 [&::-webkit-details-marker]:hidden">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-on-primary">{visits[0].customer_name[0]}</span>
            <span className="min-w-0 flex-1"><strong className="block truncate text-lg">{visits[0].customer_name}</strong><span className="text-muted-foreground">{visits.length} {visits.length === 1 ? 'cita' : 'citas'}</span></span>
            <ChevronDown size={22} className="text-primary transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3">
            <button type="button" onClick={() => onNew({ from: visits[0] })} className="btn-primary mb-1 w-full"><CalendarPlus size={18} /> Agendar</button>
            <ul>{visits.map(a => <AppointmentRow key={a.id} appointment={a} showDate onOpen={() => onOpen(a)} />)}</ul>
          </div>
        </details>
      ))}
    </div>
  );
}
