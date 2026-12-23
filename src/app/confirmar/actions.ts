'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export async function respond(form: FormData) {
  const token = String(form.get('token'));
  const supabase = await createSupabaseServerClient();
  // Si la cita ya cambió, la página vuelve a cargar y muestra cómo quedó.
  await supabase.rpc('respond_by_token', { p_token: token, p_confirm: form.get('answer') === 'confirm' });
  redirect(`/confirmar?token=${encodeURIComponent(token)}`);
}
