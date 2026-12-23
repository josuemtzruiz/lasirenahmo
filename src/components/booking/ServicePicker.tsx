'use client';

import { useState } from 'react';
import Presence from '@/components/ui/Presence';
import { MAX_SERVICES, teamFor } from '@/lib/booking';
import { SITE } from '@/lib/site';
import { cn } from '@/lib/utils';
import type { Category, Service, TeamMember } from '@/types';
import ServiceCard from './ServiceCard';
import ServiceDetail from './ServiceDetail';

export default function ServicePicker({ categories, services, team, selectedIds, onToggle }: {
  categories: Category[]; services: Service[]; team: TeamMember[]; selectedIds: string[]; onToggle: (id: string) => void;
}) {
  const [filter, setFilter] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ service: Service; photo: number } | null>(null);

  if (services.length === 0) {
    return <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="btn-primary text-lg">Agenda por Instagram</a>;
  }

  const used = categories.filter(c => services.some(s => s.category_id === c.id));
  const isSelected = (s: Service) => selectedIds.includes(s.id);
  // Se bloquea lo que ninguna profesional puede hacer junto con lo ya elegido.
  const isBlocked = (s: Service) =>
    !isSelected(s) && (selectedIds.length >= MAX_SERVICES || teamFor(team, [...selectedIds, s.id]).length === 0);

  return (
    <div>
      {used.length > 1 && (
        <div role="group" aria-label="Filtrar por categoría" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 py-1">
          <button type="button" aria-pressed={!filter} onClick={() => setFilter(null)} className="chip">Todo</button>
          {used.map(c => <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => setFilter(c.id)} className="chip">{c.name}</button>)}
        </div>
      )}
      <ul className={cn('grid gap-4 sm:grid-cols-2 sm:gap-6', services.length > 3 && 'grid-cols-2 gap-3', services.length > 2 && 'lg:grid-cols-3')}>
        {used.filter(c => !filter || c.id === filter).flatMap(c => services.filter(s => s.category_id === c.id)).map(service => (
          <ServiceCard key={service.id} service={service} selected={isSelected(service)} blocked={isBlocked(service)}
            onToggle={() => onToggle(service.id)} onDetail={photo => setDetail({ service, photo })} />
        ))}
      </ul>
      <Presence>{detail && (
        <ServiceDetail
          service={detail.service}
          photo={detail.photo}
          staffNames={teamFor(team, [detail.service.id]).map(t => t.full_name ?? 'Nuestro equipo')}
          selected={isSelected(detail.service)}
          blocked={isBlocked(detail.service)}
          onToggle={() => onToggle(detail.service.id)}
          onClose={() => setDetail(null)}
        />
      )}</Presence>
    </div>
  );
}
