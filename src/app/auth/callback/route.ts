import { type NextRequest, NextResponse } from 'next/server';
import { safePath } from '@/lib/redirect';
import { createSupabaseServerClient } from '@/lib/supabase-server';

/** Regreso de Google y de los correos (confirmar cuenta, cambiar contraseña). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + safePath(searchParams.get('next'), origin));
  }
  return NextResponse.redirect(`${origin}/enlace-vencido`);
}
