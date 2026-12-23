'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';
import { toast } from 'sonner';
import ErrorText from '@/components/ui/ErrorText';
import Modal from '@/components/ui/Modal';
import { useAction } from '@/hooks/useAction';
import { serviceNames } from '@/lib/booking';
import { supabase } from '@/lib/supabase';
import type { Appointment } from '@/types';

export default function ReviewDialog({ appointment, userId, onDone, onClose }: { appointment: Appointment; userId: string; onDone: () => void; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const { busy, error, run } = useAction();

  const save = () => run(async () => {
    await supabase.from('reviews').insert({ user_id: userId, appointment_id: appointment.id, rating, comment: comment.trim() || null }).throwOnError();
    toast.success('¡Gracias por tu opinión!');
    onDone();
  });

  return (
    <Modal title="¿Cómo te fue?" onClose={onClose}>
      <p className="mb-4">{serviceNames(appointment)}</p>
      <fieldset className="mb-5">
        <legend className="label">Tu calificación</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map(n => (
            <label key={n} className="cursor-pointer rounded-xl p-2 has-focus-visible:outline-3 has-focus-visible:outline-primary">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} de 5`} />
              <Star size={34} className={n <= rating ? 'fill-star text-star' : 'text-field'} />
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor="review-comment" className="label">Comentario <span className="font-normal">(opcional)</span></label>
      <textarea id="review-comment" rows={3} maxLength={500} value={comment} onChange={e => setComment(e.target.value)} className="field" />
      <p className="hint mb-5">Se publica en la página con tu primer nombre.</p>
      <ErrorText>{error}</ErrorText>
      <button type="button" disabled={!rating || busy} onClick={save} className="btn-primary w-full">{busy ? 'Enviando…' : 'Enviar opinión'}</button>
    </Modal>
  );
}
