'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Clock, Contact, House, LogOut, Plus, Sparkles, UsersRound } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { supabase } from '@/lib/supabase';
import type { Appointment, Profile } from '@/types';
import AgendaTab from './AgendaTab';
import AppointmentDialog from './AppointmentDialog';
import AppointmentsTab from './AppointmentsTab';
import ClientsTab from './ClientsTab';
import NewAppointmentDialog from './NewAppointmentDialog';
import ScheduleTab from './ScheduleTab';
import ServicesTab from './ServicesTab';
import TeamTab from './TeamTab';

const TABS = [
  { slug: 'agenda', label: 'Agenda', icon: House, adminOnly: false },
  { slug: 'citas', label: 'Citas', icon: CalendarDays, adminOnly: false },
  { slug: 'clientas', label: 'Clientas', icon: Contact, adminOnly: true },
  { slug: 'servicios', label: 'Servicios', icon: Sparkles, adminOnly: true },
  { slug: 'equipo', label: 'Equipo', icon: UsersRound, adminOnly: true },
  { slug: 'horarios', label: 'Horarios', icon: Clock, adminOnly: false },
];

export default function Dashboard({ me }: { me: Profile }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState<Appointment | null>(null);
  const [creating, setCreating] = useState<{ from?: Appointment } | null>(null);

  const tabs = TABS.filter(t => !t.adminOnly || me.role === 'admin');
  const tab = tabs.find(t => t.slug === params.get('tab')) ?? tabs[0];

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace('/admin');
  };

  return (
    <div className="min-h-dvh md:flex">
      <aside className="border-b md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between py-2 pl-5 pr-2">
          <span className="font-heading text-xl font-bold">La Sirena</span>
          <span className="flex"><ThemeToggle /><button type="button" onClick={logout} aria-label="Cerrar sesión" className="btn-icon"><LogOut size={20} /></button></span>
        </div>
        <nav aria-label="Panel" className="flex gap-1 overflow-x-auto px-3 pb-2 md:flex-col">
          {tabs.map(({ slug, label, icon: Icon }) => (
            <button key={slug} type="button" aria-current={slug === tab.slug ? 'page' : undefined} onClick={() => router.replace(`?tab=${slug}`, { scroll: false })}
              className="flex min-h-12 shrink-0 items-center gap-2.5 rounded-xl px-4 font-bold hover:bg-blush aria-[current=page]:bg-primary aria-[current=page]:text-on-primary">
              <Icon size={18} /> {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-5xl p-4 pb-16 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold">{tab.label}</h1>
          <button type="button" onClick={() => setCreating({})} className="btn-primary"><Plus size={18} /> Nueva cita</button>
        </div>
        {tab.slug === 'agenda' && <AgendaTab onOpen={setOpen} />}
        {tab.slug === 'citas' && <AppointmentsTab onOpen={setOpen} />}
        {tab.slug === 'clientas' && <ClientsTab onOpen={setOpen} />}
        {tab.slug === 'servicios' && <ServicesTab />}
        {tab.slug === 'equipo' && <TeamTab />}
        {tab.slug === 'horarios' && <ScheduleTab me={me} />}
      </main>

      {open && <AppointmentDialog appointment={open} onNextVisit={() => { setCreating({ from: open }); setOpen(null); }} onClose={() => setOpen(null)} />}
      {creating && <NewAppointmentDialog me={me} from={creating.from} onClose={() => setCreating(null)} />}
    </div>
  );
}
