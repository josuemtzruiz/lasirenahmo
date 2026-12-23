'use client';

import { useState } from 'react';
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
      <div className="relative -mx-5 -mt-5 mb-3 aspect-square sm:-mx-6 sm:-mt-6 sm:aspect-[4/3]">
        <ServicePhoto image={photos[current]} sizes="(max-width: 672px) 100vw, 672px" alt={`${service.name}, foto ${current + 1}`} />
      </div>
      {photos.length > 1 && (
        <div className="mb-5 flex gap-2 overflow-x-auto p-1">
          {photos.map((photo, i) => (
            <button key={photo.id} type="button" aria-label={`Ver foto ${i + 1} de ${photos.length}`} aria-pressed={i === current} onClick={() => setCurrent(i)}
              className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl aria-pressed:ring-3 aria-pressed:ring-primary">
              <ServicePhoto image={photo} sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <p className="mt-5 flex items-baseline gap-3 text-xl"><strong className="font-heading text-4xl">{formatPrice(service.price)}</strong> {formatDuration(service.duration_minutes)}</p>
      {service.description && <p className="mt-3 whitespace-pre-line text-lg">{service.description}</p>}
      <p className="mt-2 text-muted-foreground">Con {staffNames.join(' o ')}</p>
      <button type="button" disabled={blocked} onClick={() => { onToggle(); onClose(); }} className={`${selected ? 'btn-outline' : 'btn-primary'} mt-6 min-h-14 w-full text-lg`}>
        {blocked ? 'Va en otra cita' : selected ? 'Quitar' : 'Lo quiero'}
      </button>
    </Modal>
  );
}
