'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import ServicePhoto from '@/components/booking/ServicePhoto';
import Loading from '@/components/ui/Loading';
import Presence from '@/components/ui/Presence';
import { formatDuration, formatPrice } from '@/lib/dates';
import { useCategories, useServices, useStaff } from './queries';
import ServiceDialog from './ServiceDialog';

export default function ServicesTab() {
  const { data: services = [], isPending } = useServices();
  const { data: categories = [] } = useCategories();
  const { data: staff = [] } = useStaff();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  if (isPending) return <Loading />;

  return (
    <div className="space-y-8">
      <button type="button" onClick={() => setEditing('new')} className="btn-primary"><Plus size={18} /> Nuevo servicio</button>
      {categories.map(category => {
        const items = services.filter(s => s.category_id === category.id);
        return (
          <section key={category.id}>
            <h2 className="mb-3 text-xl font-bold">{category.name}</h2>
            {items.length === 0 ? <p className="card p-5 text-muted-foreground">Sin servicios todavía. No se muestra en la página.</p> : (
              <ul className="card divide-y overflow-hidden">
                {items.map(s => {
                  const names = staff.filter(p => s.staff_services.some(x => x.staff_id === p.id)).map(p => p.full_name);
                  return (
                    <li key={s.id}>
                      <button type="button" onClick={() => setEditing(s.id)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-blush">
                        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl"><ServicePhoto image={s.service_images[0]} sizes="64px" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold">{s.name}{!s.is_active && ' (archivado)'}</span>
                          <span className="block">{formatPrice(s.price)} · {formatDuration(s.duration_minutes)}</span>
                          <span className={names.length ? 'text-sm text-muted-foreground' : 'text-sm font-bold text-danger'}>{names.join(', ') || 'Sin profesional: no se puede reservar'}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
      <Presence>{editing && <ServiceDialog key={editing} service={services.find(s => s.id === editing)} onCreated={setEditing} onClose={() => setEditing(null)} />}</Presence>
    </div>
  );
}
