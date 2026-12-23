import Link from 'next/link';
import { CalendarPlus, Check, MapPin } from 'lucide-react';
import { totals } from '@/lib/booking';
import { formatDay, formatPrice, formatTime, googleCalendarUrl } from '@/lib/dates';
import { DIRECTIONS_URL } from '@/lib/site';
import type { Service } from '@/types';

export default function BookingDone({ services, staffName, date, time, onAgain }: {
  services: Service[]; staffName: string; date: string; time: string; onAgain: () => void;
}) {
  const { price, minutes } = totals(services);
  const names = services.map(s => s.name).join(' + ');
  return (
    <div className="mx-auto max-w-md text-center">
      <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blush text-teal"><Check size={32} /></span>
      <h2 className="mb-2 text-3xl font-bold" role="status">¡Tu lugar está apartado!</h2>
      <p className="mb-6">Antes de tu cita te mandamos un WhatsApp para confirmar que vienes.</p>
      <div className="card mb-6 p-6">
        <p className="text-xl font-bold text-primary">{names}</p>
        <p className="text-muted-foreground">con {staffName}</p>
        <p className="mt-4 text-lg font-bold first-letter:uppercase">{formatDay(date)}</p>
        <p className="text-lg font-bold">{formatTime(time)}</p>
        <p className="mt-4 border-t pt-4">Pagas en el estudio: <strong>{formatPrice(price)}</strong></p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <a href={googleCalendarUrl(names, date, time, minutes)} target="_blank" rel="noopener noreferrer" className="btn-outline px-3"><CalendarPlus size={18} /> A mi calendario</a>
        <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn-outline px-3"><MapPin size={18} /> Cómo llegar</a>
      </div>
      <Link href="/perfil" className="btn-primary mt-3 w-full">Ver mis citas</Link>
      <button type="button" onClick={onAgain} className="btn-quiet mt-3">Reservar otra cita</button>
    </div>
  );
}
