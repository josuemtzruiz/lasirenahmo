import { totals } from '@/lib/booking';
import { formatDay, formatDuration, formatPrice, formatTime } from '@/lib/dates';
import type { Service } from '@/types';
import ServicePhoto from './ServicePhoto';

/** Boleto de la cita: fotos, cuándo, con quién y cuánto. */
export default function Summary({ services, staffName, date, time }: { services: Service[]; staffName?: string; date?: string | null; time?: string | null }) {
  const { price, minutes } = totals(services);
  return (
    <div className="flex items-stretch overflow-hidden rounded-3xl bg-card">
      <div className="flex min-h-28 w-28 shrink-0 flex-col gap-0.5 sm:w-40">
        {services.map(s => <span key={s.id} className="relative flex-1"><ServicePhoto image={s.service_images[0]} sizes="160px" /></span>)}
      </div>
      <div className="self-center p-4 sm:p-6">
        {date && time && <p className="mb-2 font-heading text-2xl font-bold leading-tight text-primary"><span className="block first-letter:uppercase">{formatDay(date)}</span>{formatTime(time)}</p>}
        <p className="text-lg font-bold">{services.map(s => s.name).join(' + ')}</p>
        <p className="text-muted-foreground">{formatPrice(price)} · {formatDuration(minutes)}{staffName && ` · con ${staffName}`}</p>
      </div>
    </div>
  );
}
