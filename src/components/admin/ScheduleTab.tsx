'use client';

import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import ErrorText from '@/components/ui/ErrorText';
import Loading from '@/components/ui/Loading';
import { useAction } from '@/hooks/useAction';
import { formatDay, formatTime, studioToday } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { DayOverride, Profile, WorkShift } from '@/types';
import { useStaff } from './queries';

const DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export default function ScheduleTab({ me }: { me: Profile }) {
  const { data: staff = [] } = useStaff();
  const [picked, setPicked] = useState<string | null>(null);
  const staffId = picked ?? (me.role === 'staff' ? me.id : (staff.find(s => s.role === 'staff')?.id ?? me.id));

  return (
    <div className="space-y-8">
      {me.role === 'admin' && staff.length > 1 && (
        <div className="max-w-sm"><label htmlFor="schedule-staff" className="label">Horario de</label>
          <select id="schedule-staff" value={staffId} onChange={e => setPicked(e.target.value)} className="field">{staff.map(s => <option key={s.id} value={s.id}>{s.full_name ?? s.email}</option>)}</select></div>
      )}
      <StaffSchedule key={staffId} staffId={staffId} />
    </div>
  );
}

function StaffSchedule({ staffId }: { staffId: string }) {
  const queryClient = useQueryClient();
  const { busy, error, run } = useAction();
  const [isOff, setIsOff] = useState(true);
  const { data, isPending } = useQuery({
    queryKey: ['admin', 'schedule', staffId],
    queryFn: async () => {
      const [shifts, overrides] = await Promise.all([
        supabase.from('business_availability').select('*').eq('staff_id', staffId).order('start_time').throwOnError(),
        supabase.from('business_availability_overrides').select('*').eq('staff_id', staffId).gte('override_date', studioToday()).order('override_date').throwOnError(),
      ]);
      return { shifts: shifts.data as WorkShift[], overrides: overrides.data as DayOverride[] };
    },
  });
  if (isPending) return <Loading />;
  const { shifts = [], overrides = [] } = data ?? {};

  const change = (action: () => PromiseLike<unknown>, message: string) => run(async () => {
    await action();
    toast.success(message);
    await queryClient.invalidateQueries({ queryKey: ['admin', 'schedule', staffId] });
  });

  /** Guarda un turno al salir del campo, solo si cambió y tiene sentido. */
  const saveShift = (shift: WorkShift, field: 'start_time' | 'end_time', value: string) => {
    if (!value || value === shift[field].slice(0, 5)) return;
    change(async () => {
      const next = { start_time: shift.start_time.slice(0, 5), end_time: shift.end_time.slice(0, 5), [field]: value };
      if (next.start_time >= next.end_time) throw { code: 'P0001', message: 'La hora de salida debe ser después de la entrada.' };
      await supabase.from('business_availability').update(next).eq('id', shift.id).throwOnError();
    }, 'Horario guardado.');
  };

  const addOverride = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const target = e.currentTarget;
    const form = new FormData(target);
    const start = isOff ? null : String(form.get('start'));
    const end = isOff ? null : String(form.get('end'));
    change(async () => {
      if (start && end && start >= end) throw { code: 'P0001', message: 'La hora de salida debe ser después de la entrada.' };
      await supabase.from('business_availability_overrides').upsert(
        { staff_id: staffId, override_date: form.get('date'), is_off_day: isOff, start_time: start, end_time: end }, { onConflict: 'staff_id,override_date' }).throwOnError();
      target.reset();
    }, 'Día guardado. Las citas que ya existían ese día no se mueven solas.');
  };

  return (
    <div className="grid items-start gap-8 *:min-w-0 lg:grid-cols-2">
      <div className="lg:col-span-2 empty:hidden"><ErrorText>{error}</ErrorText></div>
      <section>
        <h2 className="mb-3 text-xl font-bold">Cada semana</h2>
        <ul className="card divide-y">
          {WEEK.map(day => (
            <li key={day} className="p-4">
              <div className="flex items-center justify-between">
                <strong>{DAYS[day]}</strong>
                <button type="button" disabled={busy} className="btn-quiet"
                  onClick={() => change(() => supabase.from('business_availability').insert({ staff_id: staffId, day_of_week: day, start_time: '10:00', end_time: '18:00', is_active: true }).throwOnError(), 'Turno agregado.')}>
                  <Plus size={18} /> Turno
                </button>
              </div>
              {shifts.filter(s => s.day_of_week === day).map(s => (
                <div key={s.id} className="mt-2 flex items-center gap-2">
                  <input type="time" key={`${s.id}${s.start_time}`} aria-label={`${DAYS[day]}: entrada`} defaultValue={s.start_time.slice(0, 5)} onBlur={e => saveShift(s, 'start_time', e.target.value)} className="field min-w-0 px-2" />
                  <span>a</span>
                  <input type="time" key={`${s.id}${s.end_time}`} aria-label={`${DAYS[day]}: salida`} defaultValue={s.end_time.slice(0, 5)} onBlur={e => saveShift(s, 'end_time', e.target.value)} className="field min-w-0 px-2" />
                  <button type="button" disabled={busy} aria-label={`Quitar turno del ${DAYS[day]}`} className="btn-icon text-danger"
                    onClick={() => change(() => supabase.from('business_availability').delete().eq('id', s.id).throwOnError(), 'Turno quitado.')}><Trash2 size={18} /></button>
                </div>
              ))}
              {!shifts.some(s => s.day_of_week === day) && <p className="text-muted-foreground">No trabaja</p>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Días especiales</h2>
        <form onSubmit={addOverride} className="card mb-4 space-y-4 p-5">
          <div><label htmlFor="override-date" className="label">Fecha</label><input id="override-date" name="date" type="date" required min={studioToday()} className="field" /></div>
          <div role="group" aria-label="Tipo de día" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={isOff} onClick={() => setIsOff(true)} className="chip">No trabaja</button>
            <button type="button" aria-pressed={!isOff} onClick={() => setIsOff(false)} className="chip">Otro horario</button>
          </div>
          {!isOff && (
            <div className="grid grid-cols-2 gap-4">
              <div><label htmlFor="override-start" className="label">Entrada</label><input id="override-start" name="start" type="time" required defaultValue="10:00" className="field" /></div>
              <div><label htmlFor="override-end" className="label">Salida</label><input id="override-end" name="end" type="time" required defaultValue="18:00" className="field" /></div>
            </div>
          )}
          <button type="submit" disabled={busy} className="btn-primary w-full">Guardar día</button>
        </form>
        {overrides.length > 0 && (
          <ul className="card divide-y">
            {overrides.map(o => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2 pl-5 pr-2">
                <span><strong className="block first-letter:uppercase">{formatDay(o.override_date)}</strong>{o.is_off_day || !o.start_time || !o.end_time ? 'No trabaja' : `${formatTime(o.start_time)} a ${formatTime(o.end_time)}`}</span>
                <button type="button" disabled={busy} aria-label={`Quitar ${formatDay(o.override_date)}`} className="btn-icon text-danger"
                  onClick={() => change(() => supabase.from('business_availability_overrides').delete().eq('id', o.id).throwOnError(), 'Vuelve al horario normal.')}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
