'use client';

import { useState } from 'react';
import { CalendarClock, CalendarPlus, Check, Phone, UserX, X } from 'lucide-react';
import RescheduleDialog from '@/components/account/RescheduleDialog';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import StatusBadge from '@/components/ui/StatusBadge';
import { serviceNames } from '@/lib/booking';
import { formatDay, formatDuration, formatPrice, formatTime, studioNow } from '@/lib/dates';
import { appointmentMessage } from '@/lib/messages';
import { formatPhone } from '@/lib/phone';
import { isOpen } from '@/lib/status';
import type { Appointment } from '@/types';
import CopyButton from './CopyButton';
import { useRefreshAgenda, useSetStatus } from './queries';
import WhatsAppButton from './WhatsAppButton';

export default function AppointmentDialog({ appointment: a, onNextVisit, onClose }: { appointment: Appointment; onNextVisit: () => void; onClose: () => void }) {
  const refresh = useRefreshAgenda();
  const { busy, error, setStatus } = useSetStatus();
  const [moving, setMoving] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const started = a.starts_at <= studioNow();

  if (moving) return <RescheduleDialog appointmentId={a.id} onDone={() => { refresh(); onClose(); }} onClose={() => setMoving(false)} />;

  return (
    <Modal title={a.customer_name} onClose={onClose}>
      <StatusBadge status={a.status} />
      <p className="mt-3 font-heading text-3xl font-bold leading-tight"><span className="block first-letter:uppercase">{formatDay(a.starts_at)}</span>{formatTime(a.starts_at)}</p>
      <p className="mt-3 text-lg font-bold">{serviceNames(a)}</p>
      <p className="text-muted-foreground">{formatPrice(a.price_at_booking ?? 0)} · {formatDuration(a.duration_minutes)}</p>
      {a.notes && <p className="mt-4 rounded-2xl bg-blush p-4 font-bold">{a.notes}</p>}
      {a.customer_phone && <a href={`tel:${a.customer_phone}`} className="btn-quiet mt-2 px-0"><Phone size={18} /> {formatPhone(a.customer_phone)}</a>}

      <div className="mt-4"><ErrorText>{error}</ErrorText></div>
      {cancelling ? (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setCancelling(false)} className="btn-neutral px-3">Conservar cita</button>
          <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'cancelled', onClose)} className="btn-danger px-3">Cancelar cita</button>
        </div>
      ) : !isOpen(a.status) ? (
        <button type="button" onClick={onNextVisit} className="btn-primary w-full"><CalendarPlus size={18} /> Próxima visita</button>
      ) : (
        <div className="grid grid-cols-2 gap-3 *:px-3">
          {started ? (
            <>
              <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'completed', onClose)} className="btn-primary"><Check size={18} /> Sí vino</button>
              <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'no_show', onClose)} className="btn-outline"><UserX size={18} /> No vino</button>
            </>
          ) : (
            <>
              {a.status === 'pending' && <button type="button" disabled={busy} onClick={() => setStatus(a.id, 'confirmed', onClose)} className="btn-primary"><Check size={18} /> Confirmar</button>}
              <WhatsAppButton appointment={a} />
              <CopyButton text={appointmentMessage(a, 'reminder')}>Mensaje</CopyButton>
              <button type="button" onClick={() => setMoving(true)} className="btn-outline"><CalendarClock size={18} /> Mover</button>
            </>
          )}
          <button type="button" onClick={() => setCancelling(true)} className="btn-danger-quiet"><X size={18} /> Cancelar</button>
        </div>
      )}
    </Modal>
  );
}
