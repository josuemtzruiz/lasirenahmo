'use client';

import { ArrowRight, ChevronLeft } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Lashes from '@/components/lashes/Lashes';
import { teamFor, totals } from '@/lib/booking';
import { formatDuration, formatPrice } from '@/lib/dates';
import { supabase } from '@/lib/supabase';
import type { Category, Service, TeamMember } from '@/types';
import BookingDone from './BookingDone';
import ConfirmStep from './ConfirmStep';
import ServicePicker from './ServicePicker';
import SlotPicker from './SlotPicker';
import StaffPicker from './StaffPicker';
import Summary from './Summary';
import { useBookingDraft, type Step } from './useBookingDraft';

const TITLES: Record<Step, string> = {
  services: 'Elige tu look', staff: '¿Con quién?', date: '¿Cuándo?', confirm: 'Casi lista', done: '',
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
  const steps: Step[] = ['services', ...(serviceIds.length > 0 && eligible.length > 1 ? ['staff' as const] : []), 'date', 'confirm'];
  const index = steps.indexOf(step);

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
    <div className={step === 'services' ? undefined : 'mx-auto max-w-2xl'}>
      <Lashes progress={index === 0 ? 0.15 + Math.min(chosen.length, 2) * 0.15 : (index + 0.4) / steps.length} className="mb-4 w-52" />
      <h2 className="section-title"><span className="sr-only">Paso {index + 1} de {steps.length}: </span>{TITLES[step]}</h2>

      {step !== 'services' && (
        <div className="mb-8"><Summary services={chosen} staffName={staffId ? staffName : undefined} date={date} time={step === 'confirm' ? time : null} /></div>
      )}

      {step === 'services' && <ServicePicker categories={categories} services={services} team={team} selectedIds={serviceIds} onToggle={toggleService} />}
      {step === 'staff' && <StaffPicker team={eligible} onSelect={id => update({ staffId: id, date: null, time: null, step: 'date' })} />}
      {step === 'date' && staffId && (
        <SlotPicker source={{ staffId, serviceIds }} date={date} time={time} onChange={(d, t) => update({ date: d, time: t, ...(t && { step: 'confirm' }) })} />
      )}
      {step === 'confirm' && <ConfirmStep onBook={book} />}

      {index > 0 && (
        <button type="button" onClick={() => update({ step: steps[index - 1] })} className="btn-quiet mx-auto mt-6 flex"><ChevronLeft size={18} /> Regresar</button>
      )}

      {step === 'services' && chosen.length > 0 && (
        <div className="sticky bottom-3 z-30 mx-auto mt-8 flex max-w-2xl items-center justify-between gap-3 rounded-full bg-primary p-2 pl-7 text-on-primary shadow-2xl">
          <p aria-live="polite" className="leading-tight"><strong className="text-2xl">{formatPrice(price)}</strong><br />{formatDuration(minutes)}</p>
          <button type="button" className="btn min-h-14 shrink-0 bg-on-primary px-7 text-lg text-primary"
            onClick={() => update(eligible.length === 1 ? { staffId: eligible[0].id, step: 'date' } : { step: 'staff' })}>
            Elegir hora <ArrowRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}
