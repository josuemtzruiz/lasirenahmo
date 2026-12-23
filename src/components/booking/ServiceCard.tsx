import { Check, Images, Plus } from 'lucide-react';
import { formatDuration, formatPrice } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { Service } from '@/types';
import ServicePhoto from './ServicePhoto';

/** Póster: tocarlo agrega el servicio; el botón de arriba abre sus fotos. */
export default function ServiceCard({ service, selected, blocked, onToggle, onDetail }: {
  service: Service; selected: boolean; blocked: boolean; onToggle: () => void; onDetail: () => void;
}) {
  return (
    <li className={cn('@container relative aspect-[3/4] overflow-hidden rounded-3xl transition', selected && 'ring-4 ring-primary ring-offset-4 ring-offset-background', blocked && 'opacity-50')}>
      <button type="button" aria-pressed={selected} disabled={blocked} onClick={onToggle} className="group absolute inset-0 text-left text-white focus-visible:-outline-offset-4">
        <ServicePhoto image={service.service_images[0]} sizes="(max-width: 640px) 100vw, 560px" />
        <span className="absolute inset-0 bg-gradient-to-t from-black via-black/50 via-30% to-transparent to-65%" />
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3.5 @xs:p-6">
          <span className="min-w-0">
            <span className="block font-heading text-2xl font-bold leading-none @xs:text-5xl">{service.name}</span>
            <span className="mt-2 block font-bold @xs:text-xl">{formatPrice(service.price)} <span className="block text-sm font-normal @xs:inline @xs:text-lg">{formatDuration(service.duration_minutes)}</span></span>
            {blocked && <span className="mt-1 block text-sm font-bold">En otra cita</span>}
          </span>
          {!blocked && (
            <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition @xs:h-16 @xs:w-16', selected ? 'bg-primary text-on-primary' : 'bg-white text-black')}>
              {selected ? <Check size={26} strokeWidth={3} /> : <Plus size={26} strokeWidth={2.5} />}
            </span>
          )}
        </span>
      </button>
      <button type="button" onClick={onDetail} className="absolute right-3 top-3 flex min-h-11 items-center gap-1.5 rounded-full bg-black/70 px-3.5 text-sm font-bold text-white">
        <Images size={18} /> Ver <span className="sr-only">fotos y detalle de {service.name}</span>{service.service_images.length > 1 && ` ${service.service_images.length}`}
      </button>
    </li>
  );
}
