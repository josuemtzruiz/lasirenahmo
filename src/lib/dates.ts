import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { DIRECTIONS_URL, FULL_ADDRESS, SITE } from './site';

/**
 * Las citas viven en hora del estudio (Hermosillo, sin horario de verano).
 * Nunca uses `new Date('2026-12-24')`: lo lee como UTC y aquí muestra el día anterior.
 */

/** "2026-12-24" → "jueves 24 de diciembre" */
export const formatDay = (date: string) => format(parseISO(date), "EEEE d 'de' MMMM", { locale: es });

/** "2026-12-24" → "24 dic", con el año solo si no es el actual */
export const formatDayShort = (date: string) =>
  format(parseISO(date), date.slice(0, 4) === studioToday().slice(0, 4) ? 'd MMM' : 'd MMM yyyy', { locale: es });

/** "13:30:00" o "2026-12-24T13:30:00" → "1:30 PM" */
export function formatTime(time: string): string {
  const [h, m] = time.slice(-8).split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** 90 → "1 h 30 min" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
}

export const formatPrice = (price: number | string) =>
  Number(price).toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

/** Ahora en el estudio, como "2026-12-24T13:05:00". Se compara directo con `starts_at`. */
export function studioNow(now = new Date()): string {
  return now.toLocaleString('sv-SE', { timeZone: SITE.timeZone }).replace(' ', 'T');
}
export const studioToday = () => studioNow().slice(0, 10);

/** Enlace para agregar la cita a Google Calendar. */
export function googleCalendarUrl(title: string, date: string, time: string, minutes: number): string {
  const start = new Date(`${date}T${time.slice(0, 5)}:00Z`);
  const stamp = (d: Date) => d.toISOString().slice(0, 19).replace(/[-:]/g, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${title} en La Sirena`,
    dates: `${stamp(start)}/${stamp(new Date(start.getTime() + minutes * 60_000))}`,
    ctz: SITE.timeZone,
    location: FULL_ADDRESS,
    details: `Cómo llegar: ${DIRECTIONS_URL}`,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
