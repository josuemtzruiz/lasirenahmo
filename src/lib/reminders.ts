import type { SupabaseClient } from '@supabase/supabase-js';
import type { Appointment } from '@/types';
import { appointmentMessage } from './messages';
import { sendWhatsApp } from './whatsapp';

export type ReminderAppointment = Pick<Appointment, 'id' | 'customer_name' | 'customer_phone' | 'starts_at' | 'confirmation_token' | 'appointment_services'>;

export const REMINDER_FIELDS = 'id, customer_name, customer_phone, starts_at, confirmation_token, appointment_services(*)';

/** Manda el recordatorio y lo deja anotado en la cita. */
export async function sendReminder(db: SupabaseClient, a: ReminderAppointment): Promise<{ error?: string }> {
  if (!a.customer_phone) return { error: 'La cita no tiene teléfono.' };
  const result = await sendWhatsApp(a.customer_phone, appointmentMessage(a, 'reminder'));
  if (!result.error) await db.from('appointments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id).throwOnError();
  return result;
}
