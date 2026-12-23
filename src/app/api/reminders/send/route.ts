import { NextResponse, type NextRequest } from 'next/server';
import { REMINDER_FIELDS, sendReminder, type ReminderAppointment } from '@/lib/reminders';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { isOpen } from '@/lib/status';

const COOLDOWN_MS = 5 * 60 * 1000;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Recordatorio manual desde el panel. */
export async function POST(request: NextRequest) {
  const { appointmentId } = await request.json().catch(() => ({}));
  if (typeof appointmentId !== 'string') return fail('Falta la cita.', 400);

  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail('Inicia sesión de nuevo.', 401);
  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single();
  if (me?.role !== 'admin' && me?.role !== 'staff') return fail('No tienes permiso.', 403);

  // RLS: una profesional solo encuentra las citas de su propia agenda.
  const { data } = await supabase.from('appointments').select(REMINDER_FIELDS).eq('id', appointmentId).maybeSingle();
  const appointment = data as unknown as ReminderAppointment | null;
  if (!appointment || !isOpen(appointment.status)) return fail('Esa cita ya no está activa.', 404);
  if (appointment.reminder_sent_at && Date.now() - Date.parse(appointment.reminder_sent_at) < COOLDOWN_MS) return fail('Acabas de enviarle uno. Espera 5 minutos.', 429);

  const { error } = await sendReminder(supabase, appointment);
  return error ? fail(error, 502) : NextResponse.json({});
}
