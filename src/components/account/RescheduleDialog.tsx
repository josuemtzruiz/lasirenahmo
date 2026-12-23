'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import SlotPicker from '@/components/booking/SlotPicker';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { formatDay, formatTime } from '@/lib/dates';
import { supabase } from '@/lib/supabase';

/** Mover una cita. Lo usan la clienta y el equipo. */
export default function RescheduleDialog({ appointmentId, onDone, onClose }: { appointmentId: string; onDone: () => void; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const { busy, error, setError, run } = useAction();

  const save = () => run(async () => {
    try {
      await supabase.rpc('reschedule_appointment', { p_id: appointmentId, p_date: date, p_time: time }).throwOnError();
    } finally {
      queryClient.invalidateQueries({ queryKey: ['slots'] });
    }
    toast.success('Listo, tu cita quedó movida.');
    onDone();
  });

  return (
    <Modal title="Cambiar fecha u hora" onClose={onClose} wide>
      <SlotPicker source={{ appointmentId }} date={date} time={time} onChange={(d, t) => { setDate(d); setTime(t); setError(''); }} />
      <div className="mt-6">
        <ErrorText>{error}</ErrorText>
        <button type="button" disabled={!date || !time || busy} onClick={save} className="btn-primary w-full">
          {busy ? 'Guardando…' : date && time ? `Mover al ${formatDay(date)}, ${formatTime(time)}` : 'Elige día y hora'}
        </button>
      </div>
    </Modal>
  );
}
