import { addDays, format, parseISO } from 'date-fns';
import { NextResponse, type NextRequest } from 'next/server';
import { studioToday } from '@/lib/dates';
import { REMINDER_FIELDS, sendReminder, type ReminderAppointment } from '@/lib/reminders';
import { createSupabaseAdmin } from '@/lib/supabase-admin';

export const maxDuration = 60;

/** Vercel lo llama una vez al día (vercel.json): recuerda las citas de mañana que sigan sin aviso. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const day = (n: number) => format(addDays(parseISO(studioToday()), n), 'yyyy-MM-dd');
  const db = createSupabaseAdmin();
  const { data } = await db.from('appointments').select(REMINDER_FIELDS).eq('status', 'pending').is('reminder_sent_at', null)
    .gte('starts_at', day(1)).lt('starts_at', day(2)).order('starts_at').throwOnError();

  let sent = 0;
  const failed: { id: string; error: string }[] = [];
  for (const appointment of data as unknown as ReminderAppointment[]) {
    const { error } = await sendReminder(db, appointment);
    if (error) failed.push({ id: appointment.id, error }); else sent++;
  }
  if (failed.length) console.error('Recordatorios sin enviar:', failed);
  return NextResponse.json({ sent, failed });
}
