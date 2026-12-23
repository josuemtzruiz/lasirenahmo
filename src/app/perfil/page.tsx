import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import MyAppointments from '@/components/account/MyAppointments';
import ProfileForm from '@/components/account/ProfileForm';
import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';
import { getTeam } from '@/lib/home-data';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Mis citas' };

export default async function ProfilePage() {
  const supabase = await createSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');

  const [{ data: profile }, team] = await Promise.all([
    supabase.from('profiles').select('id, full_name, phone, email').eq('id', user.id).single().throwOnError(), getTeam(),
  ]);

  return (
    <>
      <SiteHeader showLogout />
      <main id="contenido" className="mx-auto min-h-[70vh] max-w-3xl space-y-12 px-4 py-10">
        <h1 className="text-4xl font-bold">Mis citas</h1>
        <MyAppointments userId={user.id} team={team} />
        <section><h2 className="mb-4 text-2xl font-bold">Mis datos</h2><ProfileForm profile={profile} /></section>
      </main>
      <SiteFooter />
    </>
  );
}
