import { Check, Images, Plus } from 'lucide-react';
import { formatDuration, formatPrice } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { Service } from '@/types';
import PhotoCarousel from './PhotoCarousel';

/** Póster: las fotos se deslizan ahí mismo y tocarlas las abre en grande. El precio sale hasta elegirlo. */
export default function ServiceCard({ service, selected, blocked, onToggle, onDetail }: {
  service: Service; selected: boolean; blocked: boolean; onToggle: () => void; onDetail: (photo: number) => void;
}) {
  const count = service.service_images.length;
  return (
    <li className={cn('@container relative aspect-[2/3] overflow-hidden rounded-3xl transition sm:aspect-[3/4]', selected && 'ring-4 ring-primary ring-offset-4 ring-offset-background', blocked && 'opacity-60')}>
      <PhotoCarousel photos={service.service_images} name={service.name} onOpen={onDetail} />
      <button type="button" onClick={() => onDetail(0)} className="absolute right-3 top-3 z-10 flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 font-bold text-black shadow-lg">
        {count > 0 && <Images size={18} />} Ver{count > 1 && ` ${count}`} <span className="sr-only">{count > 0 ? 'fotos y detalle' : 'detalle'} de {service.name}</span>
      </button>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-3 pt-20 text-white @xs:p-5 @xs:pt-28">
        <h3 className="text-2xl leading-none @xs:text-5xl">{service.name}</h3>
        <p className="mt-1.5 font-bold @xs:text-xl">{formatDuration(service.duration_minutes)}{selected && ` · ${formatPrice(service.price)}`}</p>
        <button type="button" aria-pressed={selected} disabled={blocked} onClick={onToggle}
          className={cn('btn pointer-events-auto mt-3 w-full px-3 @xs:min-h-14 @xs:text-lg', selected ? 'bg-white text-black' : 'bg-primary text-on-primary')}>
          {blocked ? 'En otra cita' : selected ? <><Check size={20} strokeWidth={3} /> Elegido</> : <><Plus size={20} strokeWidth={3} /> Elegir</>}
          <span className="sr-only"> {service.name}</span>
        </button>
      </div>
    </li>
  );
}
