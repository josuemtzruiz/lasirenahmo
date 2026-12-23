'use client';

import Link from 'next/link';
import { CalendarPlus, Check, MapPin } from 'lucide-react';
import { playfair } from '@/lib/fonts';
import { formatDay, formatPrice, formatTime, googleCalendarUrl } from '@/lib/dates';
import { DIRECTIONS_URL } from '@/lib/site';
import { useBooking } from '../BookingContext';

export default function BookingDone() {
    const { service, staff, date, time, reset } = useBooking();
    if (!service || !date || !time) return null;

    return (
        <div className="mx-auto max-w-md text-center">
            <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15 text-green-700 dark:text-green-300"><Check size={32} /></span>
            <h2 className={`${playfair.className} mb-2 text-4xl`}>¡Tu lugar está apartado!</h2>
            <p className="mb-6 text-muted-foreground">Antes de tu cita te mandaremos un WhatsApp para que confirmes tu asistencia.</p>

            <div className="mb-6 rounded-3xl border border-border bg-card p-6">
                <p className={`${playfair.className} text-2xl font-bold text-primary`}>{service.name}</p>
                {staff && <p className="text-sm text-muted-foreground">con {staff.full_name}</p>}
                <p className="mt-4 text-lg font-bold first-letter:uppercase">{formatDay(date)}</p>
                <p className="text-lg font-bold">{formatTime(time)}</p>
                <p className="mt-4 border-t border-border pt-4 text-sm">Pagas en el estudio: <strong>{formatPrice(service.price)}</strong></p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <a href={googleCalendarUrl(service.name, date, time, service.duration_minutes)} target="_blank" rel="noopener noreferrer" className="outline-button">
                    <CalendarPlus size={18} /> A mi calendario
                </a>
                <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="outline-button"><MapPin size={18} /> Cómo llegar</a>
            </div>
            <Link href="/perfil" onClick={reset} className="siren-button mt-3 block">Ver mis citas</Link>
        </div>
    );
}
