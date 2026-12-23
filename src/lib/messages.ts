import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Appointment } from '@/types';
import { serviceNames } from './booking';
import { formatDay, formatTime } from './dates';
import { FULL_ADDRESS, SITE } from './site';

/** Textos listos para pegar en Instagram o mandar por WhatsApp. */

type Message = Pick<Appointment, 'customer_name' | 'starts_at' | 'confirmation_token' | 'appointment_services'>;

export function appointmentMessage(a: Message, kind: 'booked' | 'reminder'): string {
  const name = a.customer_name.split(' ')[0];
  return [
    kind === 'booked' ? `¡Listo, ${name}! Tu cita en La Sirena:` : `Hola, ${name}. Te recordamos tu cita en La Sirena:`,
    '',
    `📅 ${formatDay(a.starts_at)}`,
    `⏰ ${formatTime(a.starts_at)}`,
    `✨ ${serviceNames(a)}`,
    `📍 ${FULL_ADDRESS}`,
    '',
    `Confirma o cancela aquí: ${SITE.url}/confirmar?token=${a.confirmation_token}`,
  ].join('\n');
}

/** Los próximos días con lugar, uno por renglón. */
export function freeSlotsMessage(slots: { slot_date: string; slot_time: string }[], maxDays = 5): string {
  const days = [...new Set(slots.map(s => s.slot_date))].slice(0, maxDays);
  return [
    'Tengo estos espacios 💕',
    '',
    ...days.map(day => `${format(parseISO(day), 'EEE d MMM', { locale: es })}: ${slots.filter(s => s.slot_date === day).map(s => formatTime(s.slot_time)).join(', ')}`),
    '',
    `Aparta el tuyo aquí: ${SITE.url}/#reservar`,
  ].join('\n');
}

/** Abre el chat de WhatsApp con el mensaje escrito; solo falta tocar "enviar". */
export const whatsAppLink = (phone: string, text: string) =>
  `https://wa.me/52${phone.replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(text)}`;
