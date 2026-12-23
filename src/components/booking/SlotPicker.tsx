'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { addMonths, format, getDay, getDaysInMonth, parseISO, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight } from 'lucide-react';
import Loading from '@/components/ui/Loading';
import { formatDay, formatTime, studioToday } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';

const QUICK_DAYS = 14;

interface SlotPickerProps {
  /** Una reserva nueva, o una cita existente que se va a mover. */
  source: { staffId: string; serviceIds: string[] } | { appointmentId: string };
  date: string | null;
  time: string | null;
  onChange: (date: string, time: string | null) => void;
}

/** Días y horarios libres. La base de datos calcula la disponibilidad; aquí solo se muestra. */
export default function SlotPicker({ source, date, time, onChange }: SlotPickerProps) {
  const [month, setMonth] = useState<Date | null>(null);

  const { data: slots, isPending, isError, refetch } = useQuery({
    queryKey: ['slots', source],
    queryFn: async () => {
      const { data } = await ('appointmentId' in source
        ? supabase.rpc('get_reschedule_slots', { p_id: source.appointmentId })
        : supabase.rpc('get_available_slots', { p_staff_id: source.staffId, p_service_ids: source.serviceIds })
      ).throwOnError();
      return data as { slot_date: string; slot_time: string }[];
    },
  });

  const byDay = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const s of slots ?? []) map.set(s.slot_date, [...(map.get(s.slot_date) ?? []), s.slot_time]);
    return map;
  }, [slots]);

  if (isPending) return <Loading>Buscando horarios…</Loading>;
  if (isError) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4">No pudimos cargar los horarios.</p>
        <button type="button" onClick={() => refetch()} className="btn-outline">Reintentar</button>
      </div>
    );
  }
  if (byDay.size === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <CalendarOff size={36} className="text-primary" />
        <p className="font-bold">Sin horarios disponibles por ahora</p>
        <p className="text-muted-foreground">Escríbenos por Instagram y buscamos un espacio.</p>
      </div>
    );
  }

  const days = [...byDay.keys()];
  const quickDays = days.slice(0, QUICK_DAYS);
  if (date && byDay.has(date) && !quickDays.includes(date)) quickDays.push(date);

  const times = date ? byDay.get(date) ?? [] : [];
  const groups = [
    { label: 'Por la mañana', times: times.filter(t => t < '12:00') },
    { label: 'Por la tarde', times: times.filter(t => t >= '12:00') },
  ].filter(g => g.times.length > 0);

  const pickDay = (day: string) => { onChange(day, null); setMonth(null); };

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold first-letter:uppercase">{date ? formatDay(date) : 'Elige un día'}</h3>
          <button type="button" aria-expanded={!!month} className="btn-quiet -mr-2 shrink-0"
            onClick={() => setMonth(month ? null : startOfMonth(parseISO(date ?? days[0])))}>
            <CalendarDays size={18} /> {month ? 'Próximos días' : 'Ver el mes'}
          </button>
        </div>
        {month ? (
          <MonthGrid month={month} setMonth={setMonth} days={days} selected={date} onSelect={pickDay} />
        ) : (
          <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-3 pt-1">
            {quickDays.map(d => (
              <button key={d} type="button" aria-pressed={d === date} onClick={() => pickDay(d)}
                className="flex h-20 w-17 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border border-field bg-card text-sm hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary">
                <span className="font-bold">{d === studioToday() ? 'hoy' : format(parseISO(d), 'EEE', { locale: es })}</span>
                <span className="text-xl font-bold leading-tight">{Number(d.slice(8))}</span>
                <span>{format(parseISO(d), 'MMM', { locale: es })}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {date && groups.length === 0 && <p className="py-4 text-center">Ese día ya se llenó. Prueba con otro.</p>}
      {groups.map(group => (
        <div key={group.label}>
          <h4 className="mb-2 font-bold text-muted-foreground">{group.label}</h4>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {group.times.map(t => (
              <button key={t} type="button" aria-pressed={t === time} onClick={() => onChange(date!, t)}
                className="min-h-12 rounded-xl border border-field bg-card font-bold hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-on-primary">
                {formatTime(t)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthGrid({ month, setMonth, days, selected, onSelect }: {
  month: Date; setMonth: (d: Date) => void; days: string[]; selected: string | null; onSelect: (day: string) => void;
}) {
  const key = format(month, 'yyyy-MM');
  return (
    <div className="rounded-2xl border p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Mes anterior" disabled={key <= days[0].slice(0, 7)} onClick={() => setMonth(addMonths(month, -1))} className="btn-icon"><ChevronLeft size={20} /></button>
        <span aria-live="polite" className="font-bold first-letter:uppercase">{format(month, 'MMMM yyyy', { locale: es })}</span>
        <button type="button" aria-label="Mes siguiente" disabled={key >= days[days.length - 1].slice(0, 7)} onClick={() => setMonth(addMonths(month, 1))} className="btn-icon"><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'].map(d => <span key={d} aria-hidden className="py-1 text-sm font-bold text-muted-foreground">{d}</span>)}
        {Array.from({ length: getDay(month) }, (_, i) => <span key={`vacio-${i}`} />)}
        {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
          const day = `${key}-${String(i + 1).padStart(2, '0')}`;
          return (
            <button key={day} type="button" disabled={!days.includes(day)} aria-pressed={day === selected} aria-label={formatDay(day)} onClick={() => onSelect(day)}
              className={cn('min-h-11 rounded-xl font-bold hover:bg-blush disabled:bg-transparent disabled:font-normal disabled:text-muted-foreground disabled:line-through disabled:opacity-60',
                'aria-pressed:bg-primary aria-pressed:text-on-primary')}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
