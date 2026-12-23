'use client';

import { useState } from 'react';
import { Check, Clock, Images, Plus } from 'lucide-react';
import { MAX_SERVICES, teamFor } from '@/lib/booking';
import { formatDuration, formatPrice } from '@/lib/dates';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';
import type { Category, Service, TeamMember } from '@/types';
import ServiceDetail from './ServiceDetail';
import ServicePhoto from './ServicePhoto';

export default function ServicePicker({ categories, services, team, selectedIds, onToggle }: {
  categories: Category[]; services: Service[]; team: TeamMember[]; selectedIds: string[]; onToggle: (id: string) => void;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const [detail, setDetail] = useState<Service | null>(null);

  if (services.length === 0) {
    return (
      <p className="py-16 text-center">
        Estamos actualizando el catálogo. Mientras tanto,{' '}
        <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="link">escríbenos por Instagram</a>.
      </p>
    );
  }

  const used = categories.filter(c => services.some(s => s.category_id === c.id));
  const isSelected = (s: Service) => selectedIds.includes(s.id);
  // Se bloquea lo que ninguna profesional puede hacer junto con lo ya elegido.
  const isBlocked = (s: Service) =>
    !isSelected(s) && (selectedIds.length >= MAX_SERVICES || teamFor(team, [...selectedIds, s.id]).length === 0);

  return (
    <div>
      {used.length > 1 && (
        <div role="group" aria-label="Filtrar por categoría" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 py-1 sm:justify-center">
          <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className="chip">Todos</button>
          {used.map(c => <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => setFilter(c.id)} className="chip">{c.name}</button>)}
        </div>
      )}

      <div className="space-y-10">
        {used.filter(c => !filter || c.id === filter).map(category => (
          <section key={category.id} aria-label={category.name}>
            {used.length > 1 && <h3 className="mb-4 text-2xl font-bold">{category.name}</h3>}
            <ul className="grid gap-4 md:grid-cols-2">
              {services.filter(s => s.category_id === category.id).map(service => (
                <li key={service.id} className={cn('card flex gap-4 p-3', isSelected(service) && 'border-primary ring-2 ring-primary')}>
                  <button type="button" onClick={() => setDetail(service)} aria-label={`Ver fotos y detalle de ${service.name}, fotos: ${service.service_images.length}`} className="relative w-28 shrink-0 overflow-hidden rounded-2xl sm:w-36">
                    <ServicePhoto image={service.service_images[0]} sizes="144px" />
                    {service.service_images.length > 1 && (
                      <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-lg bg-black/75 px-2 py-0.5 text-sm font-bold text-white"><Images size={14} /> {service.service_images.length}</span>
                    )}
                  </button>
                  <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
                    <h4 className="text-lg font-bold leading-snug">{service.name}</h4>
                    <p className="flex flex-wrap items-center gap-x-3">
                      <strong className="text-primary">{formatPrice(service.price)}</strong>
                      <span className="flex items-center gap-1 text-sm text-muted-foreground"><Clock size={14} /> {formatDuration(service.duration_minutes)}</span>
                    </p>
                    {service.description && <p className="line-clamp-2 text-sm text-muted-foreground">{service.description}</p>}
                    <div className="mt-auto flex flex-wrap items-center gap-x-3 pt-2">
                      {isBlocked(service) ? (
                        <p className="text-sm font-bold text-teal">
                          {selectedIds.length >= MAX_SERVICES ? `Máximo ${MAX_SERVICES} servicios por cita` : 'Lo hace otra profesional: resérvalo en una cita aparte'}
                        </p>
                      ) : (
                        <button type="button" aria-pressed={isSelected(service)} onClick={() => onToggle(service.id)}
                          className={cn(isSelected(service) ? 'btn-primary' : 'btn-outline', 'min-h-11 px-4')}>
                          {isSelected(service) ? <><Check size={18} /> Agregado</> : <><Plus size={18} /> Agregar</>}
                          <span className="sr-only">{service.name}</span>
                        </button>
                      )}
                      <button type="button" onClick={() => setDetail(service)} aria-hidden tabIndex={-1} className="link min-h-11 text-sm">Ver detalle</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {detail && (
        <ServiceDetail
          service={detail}
          staffNames={teamFor(team, [detail.id]).map(t => t.full_name ?? 'Nuestro equipo')}
          selected={isSelected(detail)}
          blocked={isBlocked(detail)}
          onToggle={() => onToggle(detail.id)}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
