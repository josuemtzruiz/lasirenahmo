'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { formatDuration, formatPrice } from '@/lib/dates';
import type { Service } from '@/types';
import ServicePhoto from './ServicePhoto';

/** Galería y detalle de un servicio. */
export default function ServiceDetail({ service, staffNames, selected, blocked, onToggle, onClose }: {
  service: Service; staffNames: string[]; selected: boolean; blocked: boolean; onToggle: () => void; onClose: () => void;
}) {
  const [current, setCurrent] = useState(0);
  const photos = service.service_images;

  return (
    <Modal title={service.name} onClose={onClose} wide>
      <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-2xl">
        <ServicePhoto image={photos[current]} sizes="(max-width: 672px) 100vw, 624px" alt={`${service.name}, foto ${current + 1}`} />
      </div>
      {photos.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto p-1">
          {photos.map((photo, i) => (
            <button key={photo.id} type="button" aria-label={`Ver foto ${i + 1} de ${photos.length}`} aria-pressed={i === current} onClick={() => setCurrent(i)}
              className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-transparent aria-pressed:border-primary">
              <ServicePhoto image={photo} sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-lg">
        <strong className="text-primary">{formatPrice(service.price)}</strong>
        <span className="flex items-center gap-1.5"><Clock size={18} /> {formatDuration(service.duration_minutes)}</span>
      </p>
      {service.description && <p className="mt-3 whitespace-pre-line">{service.description}</p>}
      <p className="mt-3 text-muted-foreground">Te atiende: {staffNames.join(' o ')}</p>
      <button type="button" disabled={blocked} onClick={() => { onToggle(); onClose(); }} className={`${selected ? 'btn-outline' : 'btn-primary'} mt-6 w-full`}>
        {blocked ? 'Se reserva en una cita aparte' : selected ? 'Quitar de mi cita' : 'Agregar a mi cita'}
      </button>
    </Modal>
  );
}
