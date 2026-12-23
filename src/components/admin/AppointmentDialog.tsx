'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CalendarPlus, Check, MessageCircle, Phone, UserX, X } from 'lucide-react';
import { toast } from 'sonner';
import RescheduleDialog from '@/components/account/RescheduleDialog';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import StatusBadge from '@/components/ui/StatusBadge';
import { useAction } from '@/hooks/useAction';
import { formatDay, formatDuration, formatPrice, formatTime, studioNow } from '@/lib/dates';
import { formatPhone } from '@/lib/phone';
import { isOpen } from '@/lib/status';
import { supabase } from '@/lib/supabase';
import type { Appointment, AppointmentStatus } from '@/types';

export default function AppointmentDialog({ appointment: a, onNextVisit, onClose }: { appointment: Appointment; onNextVisit: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const { busy, error, run } = useAction();
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const started = a.starts_at <= studioNow();

  const finish = (message: string) => {
    toast.success(message);
    queryClient.invalidateQueries({ queryKey: ['admin', 'appointments'] });
    onClose();
  };
  const setStatus = (status: AppointmentStatus, message: string) => run(async () => {
    await supabase.from('appointments').update({ status }).eq('id', a.id).select('id').single().throwOnError();
    finish(message);
  });
  const remind = () => run(async () => {
    const response = await fetch('/api/reminders/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appointmentId: a.id }) });
    const { error } = await response.json();
    if (error) throw { code: 'P0001', message: error };
    finish('WhatsApp enviado.');
  });

  if (moving) return <RescheduleDialog appointmentId={a.id} onDone={() => { queryClient.invalidateQueries({ queryKey: ['admin', 'appointments'] }); onClose(); }} onClose={() => setMoving(false)} />;

  return (
    <Modal title={a.customer_name} onClose={onClose}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold first-letter:uppercase">{formatDay(a.starts_at)}, {formatTime(a.starts_at)} a {formatTime(a.ends_at)}</p>
        <StatusBadge status={a.status} />
      </div>
      <ul className="divide-y rounded-2xl border px-4">
        {a.appointment_services.map(s => (
          <li key={s.position} className="flex justify-between gap-4 py-3"><span>{s.name} <span className="text-muted-foreground">({formatDuration(s.duration_minutes)})</span></span><span>{formatPrice(s.price)}</span></li>
        ))}
        <li className="flex justify-between py-3 font-bold"><span>Total</span><span>{formatPrice(a.price_at_booking ?? 0)}</span></li>
      </ul>
      {a.notes && <p className="mt-4 rounded-xl bg-blush p-4"><strong>Notas de la clienta:</strong> {a.notes}</p>}
      {a.customer_phone && <a href={`tel:${a.customer_phone}`} className="btn-quiet mt-3"><Phone size={18} /> {formatPhone(a.customer_phone)}</a>}

      <div className="mt-4"><ErrorText>{error}</ErrorText></div>
      {cancelling ? (
        <div className="rounded-2xl border border-danger p-4">
          <p className="mb-3 font-bold">¿Cancelar esta cita? Avísale a la clienta.</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setCancelling(false)} className="btn-outline px-3">No</button>
            <button type="button" disabled={busy} onClick={() => setStatus('cancelled', 'Cita cancelada.')} className="btn-danger px-3">Sí, cancelar</button>
          </div>
        </div>
      ) : isOpen(a.status) ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {started ? (
            <>
              <button type="button" disabled={busy} onClick={() => setStatus('completed', 'Cita marcada como realizada.')} className="btn-primary"><Check size={18} /> Realizada</button>
              <button type="button" disabled={busy} onClick={() => setStatus('no_show', 'Anotado: no asistió.')} className="btn-outline"><UserX size={18} /> No asistió</button>
            </>
          ) : (
            <>
              {a.status === 'pending' && <button type="button" disabled={busy} onClick={() => setStatus('confirmed', 'Cita confirmada.')} className="btn-primary"><Check size={18} /> Confirmar</button>}
              <button type="button" disabled={busy || !a.customer_phone} onClick={remind} className="btn-outline"><MessageCircle size={18} /> {a.reminder_sent_at ? 'Reenviar WhatsApp' : 'Recordar'}</button>
              <button type="button" onClick={() => setMoving(true)} className="btn-outline"><CalendarClock size={18} /> Mover</button>
            </>
          )}
          <button type="button" onClick={() => setCancelling(true)} className="btn-danger"><X size={18} /> Cancelar cita</button>
        </div>
      ) : (
        <button type="button" onClick={onNextVisit} className="btn-primary w-full"><CalendarPlus size={18} /> Agendar próxima visita</button>
      )}
    </Modal>
  );
}
