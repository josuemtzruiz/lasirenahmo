'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { addDays, addMonths, format, getDay, getDaysInMonth, parseISO, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import { formatDay, formatTime, studioToday } from '@/lib/dates';

const DAYS_AHEAD = 120;

interface SlotPickerProps {
    staffId: string;
    serviceId: string;
    /** Cita que se está moviendo: su propio horario cuenta como libre. */
    ignoreAppointmentId?: string;
    date: string | null;
    time: string | null;
    onChange: (date: string, time: string | null) => void;
}

/** Días y horarios libres. La base de datos calcula la disponibilidad; aquí solo se muestra. */
export default function SlotPicker({ staffId, serviceId, ignoreAppointmentId, date, time, onChange }: SlotPickerProps) {
    const [month, setMonth] = useState<Date | null>(null);
    const today = studioToday();

    const { data: slots, isLoading, isError, refetch } = useQuery({
        queryKey: ['slots', staffId, serviceId, ignoreAppointmentId],
        queryFn: async () => {
            const { data, error } = await supabase.rpc('get_available_slots', {
                p_staff_id: staffId,
                p_service_id: serviceId,
                p_from: today,
                p_to: format(addDays(parseISO(today), DAYS_AHEAD), 'yyyy-MM-dd'),
                p_ignore: ignoreAppointmentId ?? null,
            });
            if (error) throw error;
            return data as { slot_date: string; slot_time: string }[];
        },
        staleTime: 30_000,
        refetchOnWindowFocus: true,
    });

    const byDay = useMemo(() => {
        const map = new Map<string, string[]>();
        for (const s of slots ?? []) map.set(s.slot_date, [...(map.get(s.slot_date) ?? []), s.slot_time]);
        return map;
    }, [slots]);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground" role="status">
                <Loader2 className="animate-spin text-primary" size={28} />
                Buscando horarios…
            </div>
        );
    }
    if (isError) {
        return (
            <div className="py-12 text-center">
                <p className="mb-4 text-muted-foreground">No pudimos cargar los horarios.</p>
                <button type="button" onClick={() => refetch()} className="font-bold text-primary underline">Reintentar</button>
            </div>
        );
    }
    if (byDay.size === 0) {
        return (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
                <CalendarOff size={36} className="text-primary/50" />
                <p className="font-bold">Sin horarios disponibles por ahora</p>
                <p className="text-sm text-muted-foreground">Escríbenos por Instagram y buscamos un espacio.</p>
            </div>
        );
    }

    const days = [...byDay.keys()];
    const daySlots = date ? byDay.get(date) ?? [] : [];
    const groups = [
        { label: 'Mañana', times: daySlots.filter(t => t < '12:00') },
        { label: 'Tarde', times: daySlots.filter(t => t >= '12:00') },
    ].filter(g => g.times.length > 0);

    const pickDay = (d: string) => { onChange(d, null); setMonth(null); };

    return (
        <div className="space-y-6">
            <div>
                <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-lg font-bold">{date ? <span className="first-letter:uppercase inline-block">{formatDay(date)}</span> : 'Elige un día'}</h3>
                    <button
                        type="button"
                        onClick={() => setMonth(month ? null : startOfMonth(parseISO(date ?? days[0])))}
                        aria-expanded={!!month}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold text-primary hover:bg-primary/5"
                    >
                        <CalendarDays size={16} /> {month ? 'Ver próximos días' : 'Ver el mes'}
                    </button>
                </div>

                {month ? (
                    <MonthGrid month={month} setMonth={setMonth} firstDay={days[0]} lastDay={days[days.length - 1]}
                        available={byDay} selected={date} onSelect={pickDay} />
                ) : (
                    <div className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-3 pt-1">
                        {days.slice(0, 21).concat(date && !days.slice(0, 21).includes(date) ? [date] : []).map(d => {
                            const selected = d === date;
                            return (
                                <button
                                    key={d}
                                    type="button"
                                    aria-pressed={selected}
                                    aria-label={formatDay(d)}
                                    onClick={() => pickDay(d)}
                                    className={cn(
                                        'flex h-20 w-16 shrink-0 snap-start flex-col items-center justify-center rounded-2xl border transition-colors',
                                        selected ? 'border-primary bg-primary text-white' : 'border-border bg-card hover:border-primary'
                                    )}
                                >
                                    <span className="text-xs font-bold">{d === today ? 'hoy' : format(parseISO(d), 'EEE', { locale: es })}</span>
                                    <span className="text-xl font-bold leading-tight">{Number(d.slice(8))}</span>
                                    <span className={cn('text-xs', selected ? 'text-white' : 'text-muted-foreground')}>{format(parseISO(d), 'MMM', { locale: es })}</span>
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {date && groups.length === 0 && (
                <p className="py-6 text-center text-muted-foreground">Ese día ya se llenó. Prueba con otro.</p>
            )}
            {groups.map(group => (
                <div key={group.label}>
                    <h4 className="mb-2 text-sm font-bold text-muted-foreground">{group.label}</h4>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                        {group.times.map(t => (
                            <button
                                key={t}
                                type="button"
                                aria-pressed={t === time}
                                onClick={() => onChange(date!, t)}
                                className={cn(
                                    'min-h-12 rounded-xl border font-bold transition-colors',
                                    t === time ? 'border-primary bg-primary text-white' : 'border-primary/30 bg-card text-foreground hover:border-primary hover:bg-primary/5'
                                )}
                            >
                                {formatTime(t)}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function MonthGrid({ month, setMonth, firstDay, lastDay, available, selected, onSelect }: {
    month: Date;
    setMonth: (d: Date) => void;
    firstDay: string;
    lastDay: string;
    available: Map<string, string[]>;
    selected: string | null;
    onSelect: (d: string) => void;
}) {
    const key = format(month, 'yyyy-MM');
    return (
        <div className="rounded-2xl border border-border bg-card p-4">
            <div className="mb-3 flex items-center justify-between">
                <button type="button" aria-label="Mes anterior" disabled={key <= firstDay.slice(0, 7)} onClick={() => setMonth(addMonths(month, -1))}
                    className="rounded-xl p-3 hover:bg-primary/5 disabled:opacity-25"><ChevronLeft size={18} /></button>
                <span className="font-bold capitalize">{format(month, 'MMMM yyyy', { locale: es })}</span>
                <button type="button" aria-label="Mes siguiente" disabled={key >= lastDay.slice(0, 7)} onClick={() => setMonth(addMonths(month, 1))}
                    className="rounded-xl p-3 hover:bg-primary/5 disabled:opacity-25"><ChevronRight size={18} /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
                {['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá'].map(d => <span key={d} className="py-1 text-xs font-bold text-muted-foreground">{d}</span>)}
                {Array.from({ length: getDay(month) }, (_, i) => <span key={`v${i}`} />)}
                {Array.from({ length: getDaysInMonth(month) }, (_, i) => {
                    const d = `${key}-${String(i + 1).padStart(2, '0')}`;
                    const free = available.has(d);
                    return (
                        <button key={d} type="button" disabled={!free} aria-pressed={d === selected} aria-label={formatDay(d)} onClick={() => onSelect(d)}
                            className={cn('aspect-square rounded-xl text-sm',
                                d === selected ? 'bg-primary font-bold text-white' : free ? 'font-bold hover:bg-primary/10' : 'text-muted-foreground opacity-40')}>
                            {i + 1}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
