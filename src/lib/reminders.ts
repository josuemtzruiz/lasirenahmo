import type { SupabaseClient } from '@supabase/supabase-js';
import type { Appointment } from '@/types';
import { serviceNames } from './booking';
import { formatDay, formatTime } from './dates';
import { SITE } from './site';
import { sendWhatsApp } from './whatsapp';

export type ReminderAppointment = Pick<Appointment, 'id' | 'customer_name' | 'customer_phone' | 'starts_at' | 'status' | 'reminder_sent_at' | 'appointment_services'> & { confirmation_token: string };

export const REMINDER_FIELDS = 'id, customer_name, customer_phone, starts_at, status, reminder_sent_at, confirmation_token, appointment_services(*)';

/** Manda el recordatorio con el enlace para confirmar o cancelar, y lo deja anotado en la cita. */
export async function sendReminder(db: SupabaseClient, a: ReminderAppointment): Promise<{ error?: string }> {
  if (!a.customer_phone) return { error: 'La cita no tiene teléfono.' };
  const link = `${process.env.NEXT_PUBLIC_APP_URL || SITE.url}/confirmar?token=${a.confirmation_token}`;
  const result = await sendWhatsApp(a.customer_phone, [
    `Hola, ${a.customer_name.split(' ')[0]}. Te recordamos tu cita en La Sirena:`,
    '',
    `📅 ${formatDay(a.starts_at)}`,
    `⏰ ${formatTime(a.starts_at)}`,
    `✨ ${serviceNames(a)}`,
    '',
    `Confirma o cancela aquí: ${link}`,
  ].join('\n'));
  if (!result.error) await db.from('appointments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id).throwOnError();
  return result;
}
