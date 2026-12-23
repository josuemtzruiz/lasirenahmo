'use client';

import { ArrowRight, ChevronLeft } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { teamFor, totals } from '@/lib/booking';
import { formatDay, formatDuration, formatPrice, formatTime } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Category, Service, TeamMember } from '@/types';
import BookingDone from './BookingDone';
import ConfirmStep from './ConfirmStep';
import ServicePicker from './ServicePicker';
import SlotPicker from './SlotPicker';
import StaffPicker from './StaffPicker';
import { useBookingDraft, type Step } from './useBookingDraft';

const TITLES: Record<Step, string> = {
  services: '¿Qué te vas a hacer?', staff: '¿Con quién?', date: '¿Cuándo te esperamos?', confirm: 'Confirma tu cita', done: '',
};

export default function BookingFlow({ categories, services, team }: { categories: Category[]; services: Service[]; team: TeamMember[] }) {
  const queryClient = useQueryClient();
  const { draft, update, reset } = useBookingDraft(services, team);
  const { step, serviceIds, staffId, date, time } = draft;

  const chosen = serviceIds.map(id => services.find(s => s.id === id)!);
  const { price, minutes } = totals(chosen);
  const eligible = teamFor(team, serviceIds);
  const staffName = team.find(t => t.id === staffId)?.full_name ?? 'nuestro equipo';

  // Si solo una profesional puede atenderla, no se pregunta con quién.
  const steps: { id: Step; label: string }[] = [
    { id: 'services', label: 'Servicios' },
    ...(serviceIds.length > 0 && eligible.length > 1 ? [{ id: 'staff' as const, label: 'Profesional' }] : []),
    { id: 'date', label: 'Fecha' },
    { id: 'confirm', label: 'Confirmar' },
  ];
  const index = steps.findIndex(s => s.id === step);

  const toggleService = (id: string) => update({
    serviceIds: serviceIds.includes(id) ? serviceIds.filter(x => x !== id) : [...serviceIds, id],
    staffId: null, date: null, time: null,
  });

  const book = async (phone: string, notes: string) => {
    try {
      await supabase.rpc('book_appointment', {
        p_service_ids: serviceIds, p_staff_id: staffId, p_date: date, p_time: time, p_phone: phone, p_notes: notes,
      }).throwOnError();
    } finally {
      queryClient.invalidateQueries({ queryKey: ['slots'] });
      queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
    }
    update({ step: 'done' });
  };

  if (step === 'done' && date && time) return <BookingDone services={chosen} staffName={staffName} date={date} time={time} onAgain={reset} />;

  return (
    <div>
      <ol aria-label="Pasos de la reserva" className="mb-6 flex justify-center gap-3 sm:gap-6">
        {steps.map((s, i) => (
          <li key={s.id} aria-current={i === index ? 'step' : undefined} className={cn('flex items-center gap-2', i === index ? 'font-bold text-primary' : 'text-muted-foreground')}>
            <span className={cn('flex h-8 w-8 items-center justify-center rounded-full border border-field text-sm font-bold', i <= index && 'border-primary bg-primary text-on-primary')}>{i + 1}</span>
            <span className={cn(i !== index && 'sr-only sm:not-sr-only')}>{s.label}</span>
          </li>
        ))}
      </ol>
      <h2 className="section-title mb-8">{TITLES[step]}</h2>

      {step !== 'services' && (
        <div className="card mx-auto mb-6 max-w-2xl px-5 py-4">
          <p className="font-bold">{chosen.map(s => s.name).join(' + ')}</p>
          <p>{formatDuration(minutes)} · {formatPrice(price)}{staffId && ` · con ${staffName}`}</p>
          {step === 'confirm' && date && time && <p className="font-bold text-primary first-letter:uppercase">{formatDay(date)}, {formatTime(time)}</p>}
        </div>
      )}

      {step === 'services' && <ServicePicker categories={categories} services={services} team={team} selectedIds={serviceIds} onToggle={toggleService} />}
      {step === 'staff' && <StaffPicker team={eligible} onSelect={id => update({ staffId: id, date: null, time: null, step: 'date' })} />}
      {step === 'date' && staffId && (
        <div className="mx-auto max-w-2xl">
          <SlotPicker source={{ staffId, serviceIds }} date={date} time={time} onChange={(d, t) => update({ date: d, time: t, ...(t && { step: 'confirm' }) })} />
        </div>
      )}
      {step === 'confirm' && <ConfirmStep onBook={book} />}

      {index > 0 && (
        <button type="button" onClick={() => update({ step: steps[index - 1].id })} className="btn-quiet mx-auto mt-6 flex"><ChevronLeft size={18} /> Regresar</button>
      )}

      {step === 'services' && chosen.length > 0 && (
        <div className="sticky bottom-3 z-30 mx-auto mt-8 flex max-w-2xl items-center justify-between gap-3 rounded-3xl border border-primary bg-card p-3 pl-5 shadow-xl">
          <p aria-live="polite" className="text-sm leading-snug sm:text-base">
            <strong>{chosen.length} {chosen.length === 1 ? 'servicio' : 'servicios'} · {formatPrice(price)}</strong><br />{formatDuration(minutes)}
          </p>
          <button type="button" className="btn-primary shrink-0 px-5"
            onClick={() => update(eligible.length === 1 ? { staffId: eligible[0].id, step: 'date' } : { step: 'staff' })}>
            Continuar <ArrowRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
