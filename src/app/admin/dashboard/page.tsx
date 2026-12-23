import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import Dashboard from '@/components/admin/Dashboard';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import type { Profile } from '@/types';

export const metadata: Metadata = { title: 'Panel', robots: { index: false } };

/** Solo entra el equipo. Lo que cada quien puede leer o cambiar lo decide la base de datos (RLS). */
export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/admin');
  const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>();
  if (me?.role !== 'admin' && me?.role !== 'staff') redirect('/');
  return <Dashboard me={me} />;
}
