'use client';

import { useQuery } from '@tanstack/react-query';
import { formatTime } from '@/lib/dates';
import { freeSlotsMessage } from '@/lib/messages';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types';
import CopyButton from './CopyButton';
import type { AdminService } from './queries';

/** Huecos del día (tocar uno agenda ahí) y botón para pasar los próximos por chat. */
export default function FreeSlots({ staff, services, day, showName, onPick }: {
  staff: Profile; services: AdminService[]; day: string; showName: boolean; onPick: (time: string) => void;
}) {
  // Se mide con su servicio más corto: si ese no cabe, no cabe ninguno.
  const shortest = services.filter(s => s.is_active && s.staff_services.some(x => x.staff_id === staff.id)).sort((a, b) => a.duration_minutes - b.duration_minutes)[0];
  const source = { staffId: staff.id, serviceIds: shortest ? [shortest.id] : [] };
  const { data: slots = [], isPending } = useQuery({
    queryKey: ['slots', source],
    queryFn: async () => (await supabase.rpc('get_available_slots', { p_staff_id: source.staffId, p_service_ids: source.serviceIds }).throwOnError()).data as { slot_date: string; slot_time: string }[],
    enabled: !!shortest,
  });
  if (!shortest || isPending) return null;
  const today = slots.filter(s => s.slot_date === day);

  return (
    <section aria-label={`Horas libres${showName ? ` de ${staff.full_name}` : ''}`} className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl">{today.length ? 'Libre' : 'Sin horas libres'}{showName && ` · ${staff.full_name}`}</h3>
        {slots.length > 0 && <CopyButton text={freeSlotsMessage(slots)} className="btn-quiet">Copiar horarios libres</CopyButton>}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
        {today.map(s => (
          <button key={s.slot_time} type="button" onClick={() => onPick(s.slot_time)} aria-label={`Agendar a las ${formatTime(s.slot_time)}`}
            className="min-h-14 rounded-2xl border-2 border-dashed border-field font-bold hover:border-primary hover:bg-blush">{formatTime(s.slot_time)}</button>
        ))}
      </div>
    </section>
  );
}
