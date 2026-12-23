'use client';

import { useState } from 'react';
import { ChevronDown, Phone } from 'lucide-react';
import Loading from '@/components/ui/Loading';
import { formatPhone } from '@/lib/phone';
import type { Appointment } from '@/types';
import AppointmentRow from './AppointmentRow';
import { useAppointments } from './queries';

/** Clientas según sus citas del último año. */
export default function ClientsTab({ onOpen }: { onOpen: (a: Appointment) => void }) {
  const { data = [], isPending } = useAppointments();
  const [search, setSearch] = useState('');
  if (isPending) return <Loading />;

  const groups = new Map<string, Appointment[]>();
  for (const a of [...data].reverse()) {
    const key = a.user_id ?? (a.customer_phone || a.customer_name);
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  const query = search.trim().toLowerCase();
  const clients = [...groups.entries()].filter(([, [last]]) => `${last.customer_name} ${last.customer_phone} ${last.customer_email}`.toLowerCase().includes(query));

  return (
    <div className="space-y-5">
      <input type="search" aria-label="Buscar clienta" placeholder="Nombre, teléfono o correo" value={search} onChange={e => setSearch(e.target.value)} className="field" />
      {clients.length === 0 && <p className="card p-8 text-center">No encontramos clientas.</p>}
      {clients.map(([key, visits]) => (
        <details key={key} className="card group overflow-hidden">
          <summary className="flex min-h-16 list-none items-center gap-4 px-5 py-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1"><strong className="block">{visits[0].customer_name}</strong><span className="text-muted-foreground">{visits.length} {visits.length === 1 ? 'cita' : 'citas'} en el último año</span></span>
            <ChevronDown size={20} className="text-primary transition-transform group-open:rotate-180" />
          </summary>
          {visits[0].customer_phone && <a href={`tel:${visits[0].customer_phone}`} className="btn-quiet ml-2"><Phone size={18} /> {formatPhone(visits[0].customer_phone)}</a>}
          <ul className="divide-y border-t">{visits.map(a => <AppointmentRow key={a.id} appointment={a} showDate onOpen={() => onOpen(a)} />)}</ul>
        </details>
      ))}
    </div>
  );
}
