import Link from 'next/link';
import { CalendarPlus, Navigation } from 'lucide-react';
import Lashes from '@/components/lashes/Lashes';
import { totals } from '@/lib/booking';
import { googleCalendarUrl } from '@/lib/dates';
import { DIRECTIONS_URL } from '@/lib/site';
import type { Service } from '@/types';
import Summary from './Summary';

export default function BookingDone({ services, staffName, date, time, onAgain }: {
  services: Service[]; staffName: string; date: string; time: string; onAgain: () => void;
}) {
  const names = services.map(s => s.name).join(' + ');
  return (
    <div className="mx-auto max-w-lg">
      <Lashes className="mb-4 w-52" />
      <h2 className="section-title" role="status">¡Te esperamos!</h2>
      <Summary services={services} staffName={staffName} date={date} time={time} />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <a href={googleCalendarUrl(names, date, time, totals(services).minutes)} target="_blank" rel="noopener noreferrer" className="btn-primary px-3"><CalendarPlus size={18} /> Calendario</a>
        <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn-primary px-3"><Navigation size={18} /> Cómo llegar</a>
        <Link href="/perfil" className="btn-outline px-3">Mis citas</Link>
        <button type="button" onClick={onAgain} className="btn-outline px-3">Otra cita</button>
      </div>
    </div>
  );
}
