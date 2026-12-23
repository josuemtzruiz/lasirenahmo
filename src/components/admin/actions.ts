'use server';

import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase-server';

/** Muestra en la página pública lo que se acaba de guardar, sin esperar el minuto de caché. */
export async function refreshHome() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) revalidatePath('/');
}
