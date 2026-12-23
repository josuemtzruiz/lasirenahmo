'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Star } from 'lucide-react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Loading from '@/components/ui/Loading';
import StatusBadge from '@/components/ui/StatusBadge';
import Stars from '@/components/ui/Stars';
import Presence from '@/components/ui/Presence';
import { serviceNames } from '@/lib/booking';
import { formatDay, formatDayShort, formatPrice, formatTime, studioNow } from '@/lib/dates';
import { DIRECTIONS_URL } from '@/lib/site';
import { isOpen } from '@/lib/status';
import { supabase } from '@/lib/supabase';
import type { Appointment, TeamMember } from '@/types';
import RescheduleDialog from './RescheduleDialog';
import ReviewDialog from './ReviewDialog';

type MyAppointment = Appointment & { reviews: { rating: number }[] };
type Dialog = { type: 'cancel' | 'move' | 'review'; appointment: MyAppointment };

/** Mismo límite que la base de datos: con menos de 24 h los cambios se piden por mensaje. */
const canChange = (a: Appointment) => a.starts_at > studioNow(new Date(Date.now() + 24 * 60 * 60 * 1000));

export default function MyAppointments({ userId, team }: { userId: string; team: TeamMember[] }) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const { data = [], isPending, isError, refetch } = useQuery({
    queryKey: ['my-appointments'],
    queryFn: async () => (await supabase.from('appointments').select('*, appointment_services(*), reviews(rating)')
      .eq('user_id', userId).order('starts_at', { ascending: false }).throwOnError()).data as unknown as MyAppointment[],
  });

  if (isPending) return <Loading>Cargando tus citas…</Loading>;
  if (isError) return <div className="py-12 text-center"><p className="mb-4">No pudimos cargar tus citas.</p><button type="button" onClick={() => refetch()} className="btn-outline">Reintentar</button></div>;

  const now = studioNow();
  const upcoming = data.filter(a => isOpen(a.status) && a.ends_at > now).reverse();
  const past = data.filter(a => !upcoming.includes(a));
  const done = () => { setDialog(null); queryClient.invalidateQueries({ queryKey: ['my-appointments'] }); };

  return (
    <div className="space-y-12">
      <section>
        <h2 className="mb-4 text-2xl font-bold">Próximas</h2>
        {upcoming.length === 0 && (
          <div className="card p-8 text-center"><p className="mb-4">No tienes citas próximas.</p><Link href="/#reservar" className="btn-primary">Reservar una cita</Link></div>
        )}
        <ul className="space-y-4">
          {upcoming.map(a => (
            <li key={a.id} className="card p-6">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-xl font-bold">{serviceNames(a)}</h3>
                <StatusBadge status={a.status} />
              </div>
              <p className="text-lg font-bold text-primary first-letter:uppercase">{formatDay(a.starts_at)}, {formatTime(a.starts_at)}</p>
              <p className="text-muted-foreground">con {team.find(t => t.id === a.staff_id)?.full_name ?? 'nuestro equipo'} · {formatPrice(a.price_at_booking ?? 0)}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                {canChange(a) && <button type="button" onClick={() => setDialog({ type: 'move', appointment: a })} className="btn-outline">Cambiar fecha</button>}
                {canChange(a) && <button type="button" onClick={() => setDialog({ type: 'cancel', appointment: a })} className="btn-danger-quiet">Cancelar</button>}
                <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn-quiet"><MapPin size={18} /> Cómo llegar</a>
              </div>
              {!canChange(a) && <p className="mt-3 text-muted-foreground">Faltan menos de 24 horas. Si algo cambió, escríbenos por Instagram.</p>}
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Historial</h2>
          <ul className="card divide-y">
            {past.map(a => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div><p className="font-bold">{serviceNames(a)}</p><p className="text-muted-foreground">{formatDayShort(a.starts_at)}, {formatTime(a.starts_at)}</p></div>
                <div className="flex flex-wrap items-center gap-3">
                  {a.status === 'completed' && (a.reviews[0]
                    ? <Stars rating={a.reviews[0].rating} />
                    : <button type="button" onClick={() => setDialog({ type: 'review', appointment: a })} className="btn-quiet"><Star size={18} /> Calificar</button>)}
                  <StatusBadge status={a.status} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Presence>{dialog?.type === 'move' && <RescheduleDialog appointmentId={dialog.appointment.id} onDone={done} onClose={() => setDialog(null)} />}</Presence>
      <Presence>{dialog?.type === 'review' && <ReviewDialog appointment={dialog.appointment} userId={userId} onDone={done} onClose={() => setDialog(null)} />}</Presence>
      <Presence>{dialog?.type === 'cancel' && (
        <ConfirmDialog title="¿Cancelar tu cita?" confirmLabel="Cancelar cita" backLabel="Conservar cita" onClose={() => setDialog(null)}
          onConfirm={async () => {
            await supabase.rpc('cancel_appointment', { p_id: dialog.appointment.id }).throwOnError();
            toast.success('Tu cita quedó cancelada.');
            queryClient.invalidateQueries({ queryKey: ['my-appointments'] });
          }}>
          <p><strong>{serviceNames(dialog.appointment)}</strong>, {formatDay(dialog.appointment.starts_at)} a las {formatTime(dialog.appointment.starts_at)}. Otra persona podrá tomar ese horario.</p>
        </ConfirmDialog>
      )}</Presence>
    </div>
  );
}
