import { MessageCircle } from 'lucide-react';
import { appointmentMessage, whatsAppLink } from '@/lib/messages';
import { supabase } from '@/lib/supabase';
import { cn } from '@/lib/utils';
import type { Appointment } from '@/types';

/** Abre WhatsApp con el recordatorio escrito. Queda anotado para que el envío automático no lo repita. */
export default function WhatsAppButton({ appointment: a, kind = 'reminder', compact }: { appointment: Appointment; kind?: 'booked' | 'reminder'; compact?: boolean }) {
  if (!a.customer_phone) return null;
  const note = () => { supabase.from('appointments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id).then(); };
  return (
    <a href={whatsAppLink(a.customer_phone, appointmentMessage(a, kind))} target="_blank" rel="noopener noreferrer" onClick={kind === 'reminder' ? note : undefined}
      aria-label={`WhatsApp a ${a.customer_name}`} className={cn(compact ? 'btn-icon bg-[#25d366] text-black hover:bg-[#25d366]/80' : 'btn bg-[#25d366] text-black')}>
      <MessageCircle size={20} /> {!compact && 'WhatsApp'}
    </a>
  );
}
