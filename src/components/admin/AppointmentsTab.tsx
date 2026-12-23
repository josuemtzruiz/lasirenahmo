'use client';

import { useState } from 'react';
import Loading from '@/components/ui/Loading';
import { studioNow } from '@/lib/dates';
import { STATUS } from '@/lib/status';
import type { Appointment, AppointmentStatus } from '@/types';
import AppointmentRow from './AppointmentRow';
import { useAppointments, useStaff } from './queries';

const PAGE = 30;
const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export default function AppointmentsTab({ onOpen }: { onOpen: (a: Appointment) => void }) {
  const { data = [], isPending } = useAppointments();
  const { data: staff = [] } = useStaff();
  const [when, setWhen] = useState<'upcoming' | 'past'>('upcoming');
  const [status, setStatus] = useState<AppointmentStatus | ''>('');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  if (isPending) return <Loading />;

  const now = studioNow();
  const query = plain(search.trim());
  const digits = query.replace(/\D/g, '');
  const found = data.filter(a =>
    (when === 'upcoming' ? a.ends_at >= now : a.ends_at < now)
    && (!status || a.status === status)
    && (!query || plain(a.customer_name).includes(query) || (digits.length > 2 && a.customer_phone.replace(/\D/g, '').includes(digits))));
  if (when === 'past') found.reverse();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Periodo" className="flex gap-2">
          <button type="button" aria-pressed={when === 'upcoming'} onClick={() => setWhen('upcoming')} className="chip">Próximas</button>
          <button type="button" aria-pressed={when === 'past'} onClick={() => setWhen('past')} className="chip">Pasadas</button>
        </div>
        <select aria-label="Estado" value={status} onChange={e => setStatus(e.target.value as AppointmentStatus | '')} className="field w-auto">
          <option value="">Todos los estados</option>
          {Object.entries(STATUS).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input type="search" aria-label="Buscar por nombre o teléfono" placeholder="Nombre o teléfono" value={search} onChange={e => setSearch(e.target.value)} className="field min-w-48 flex-1" />
      </div>
      {found.length === 0 ? <p className="card p-8 text-center">No hay citas con esos filtros.</p> : (
        <ul className="card divide-y overflow-hidden">
          {found.slice(0, limit).map(a => <AppointmentRow key={a.id} appointment={a} showDate onOpen={() => onOpen(a)}
            staffName={staff.length > 1 ? staff.find(s => s.id === a.staff_id)?.full_name : null} />)}
        </ul>
      )}
      {found.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn-outline mx-auto flex">Ver más ({found.length - limit})</button>}
    </div>
  );
}
