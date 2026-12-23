import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import SiteHeader from '@/components/layout/SiteHeader';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatDay, formatTime } from '@/lib/dates';
import { DIRECTIONS_URL } from '@/lib/site';
import { isOpen } from '@/lib/status';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import type { AppointmentStatus } from '@/types';
import { respond } from './actions';

export const metadata: Metadata = { title: 'Confirma tu cita', robots: { index: false }, referrer: 'no-referrer' };

/** Enlace del recordatorio de WhatsApp. Abrirlo no cambia nada: hay que tocar un botón. */
export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = '' } = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.rpc('get_appointment_by_token', { p_token: token });
  const appointment = (data as { first_name: string; services: string; status: AppointmentStatus; starts_at: string; is_past: boolean }[] | null)?.[0];
  const active = appointment && isOpen(appointment.status) && !appointment.is_past;

  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto max-w-md px-4 py-12 text-center">
        {!appointment ? (
          <><h1 className="mb-3 text-3xl font-bold">Este enlace no es válido</h1><p className="mb-6">Revisa que esté completo o busca tu cita en tu cuenta.</p><Link href="/perfil" className="btn-primary">Ver mis citas</Link></>
        ) : (
          <>
            <h1 className="mb-6 text-3xl font-bold">
              {active ? (appointment.status === 'confirmed' ? `¡Te esperamos, ${appointment.first_name}!` : `Hola, ${appointment.first_name}. ¿Vienes a tu cita?`) : 'Tu cita'}
            </h1>
            <div className="card mb-6 p-6">
              <p className="text-xl font-bold text-primary">{appointment.services}</p>
              <p className="my-2 text-lg font-bold first-letter:uppercase">{formatDay(appointment.starts_at)}, {formatTime(appointment.starts_at)}</p>
              <StatusBadge status={appointment.status} />
            </div>
            {active ? (
              <form action={respond} className="grid gap-3">
                <input type="hidden" name="token" value={token} />
                {appointment.status === 'pending' && <button name="answer" value="confirm" className="btn-primary">Sí, ahí estaré</button>}
                <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn-outline"><MapPin size={18} /> Cómo llegar</a>
                <details>
                  <summary className="link inline-flex min-h-12 items-center">No puedo ir</summary>
                  <p className="mb-3">Vamos a liberar tu horario para otra clienta.</p>
                  <button name="answer" value="cancel" className="btn-danger w-full">Cancelar mi cita</button>
                </details>
              </form>
            ) : <Link href="/#reservar" className="btn-primary">Reservar otra cita</Link>}
          </>
        )}
      </main>
    </>
  );
}
