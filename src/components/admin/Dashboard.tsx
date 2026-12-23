'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CalendarDays, Clock, Contact, LogOut, Plus, Store } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import Presence from '@/components/ui/Presence';
import { SITE } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import type { Appointment, Profile } from '@/types';
import AgendaTab from './AgendaTab';
import AppointmentDialog from './AppointmentDialog';
import ClientsTab from './ClientsTab';
import CopyButton from './CopyButton';
import NewAppointmentDialog, { type NewAppointmentStart } from './NewAppointmentDialog';
import { useCategories, useServices, useStaff } from './queries';
import ScheduleTab from './ScheduleTab';
import ServicesTab from './ServicesTab';
import TeamTab from './TeamTab';

const STUDIO = [{ slug: 'servicios', label: 'Servicios' }, { slug: 'equipo', label: 'Equipo' }, { slug: 'horarios', label: 'Horarios' }];
const TITLES: Record<string, string> = { agenda: 'Agenda', clientas: 'Clientas', servicios: 'Estudio', equipo: 'Estudio', horarios: 'Estudio' };

export default function Dashboard({ me }: { me: Profile }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState<Appointment | null>(null);
  const [creating, setCreating] = useState<NewAppointmentStart | null>(null);
  // Se piden desde el inicio para que cada sección abra al instante.
  useServices(); useStaff(); useCategories();

  const isAdmin = me.role === 'admin';
  const allowed = isAdmin ? Object.keys(TITLES) : ['agenda', 'clientas', 'horarios'];
  const tab = allowed.find(t => t === params.get('tab')) ?? 'agenda';
  const inStudio = STUDIO.some(s => s.slug === tab);
  // Solo cambia la dirección: no vuelve a pedir la página al servidor.
  const go = (slug: string) => { window.history.pushState(null, '', `?tab=${slug}`); window.scrollTo(0, 0); };

  const nav = [
    { slug: 'agenda', label: 'Agenda', icon: CalendarDays, current: tab === 'agenda' },
    { slug: 'clientas', label: 'Clientas', icon: Contact, current: tab === 'clientas' },
    isAdmin ? { slug: 'servicios', label: 'Estudio', icon: Store, current: inStudio } : { slug: 'horarios', label: 'Horario', icon: Clock, current: inStudio },
  ];

  const logout = async () => {
    await supabase.auth.signOut();
    router.replace('/admin');
  };

  return (
    <div className="min-h-dvh md:flex">
      <nav aria-label="Panel" className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around gap-1 border-t bg-card px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:sticky md:inset-x-auto md:top-0 md:h-dvh md:w-60 md:shrink-0 md:flex-col md:items-stretch md:justify-start md:border-r md:border-t-0 md:p-4">
        <span className="mb-5 hidden px-3 md:-order-2 font-heading text-3xl font-bold md:block">La Sirena</span>
        {nav.map(({ slug, label, icon: Icon, current }) => (
          <button key={slug} type="button" aria-current={current ? 'page' : undefined} onClick={() => go(slug)}
            className="flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm font-bold text-muted-foreground aria-[current=page]:text-primary md:flex-none md:flex-row md:justify-start md:gap-3 md:px-4 md:text-lg md:aria-[current=page]:bg-blush">
            <Icon size={24} /> {label}
          </button>
        ))}
        <button type="button" onClick={() => setCreating({})} className="btn-primary min-h-14 px-5 md:-order-1 md:mb-4"><Plus size={22} strokeWidth={3} /> Agendar</button>
      </nav>

      <main className="mx-auto w-full min-w-0 max-w-4xl px-4 pb-32 pt-3 md:p-8">
        <div className="mb-5 flex items-center justify-between gap-2">
          <h1 className="text-4xl md:text-5xl">{isAdmin || !inStudio ? TITLES[tab] : 'Horario'}</h1>
          <span className="flex items-center">
            <CopyButton text={`${SITE.url}/#reservar`} className="btn-quiet px-3">Mi link</CopyButton>
            <ThemeToggle />
            <button type="button" onClick={logout} aria-label="Cerrar sesión" className="btn-icon"><LogOut size={20} /></button>
          </span>
        </div>
        {isAdmin && inStudio && (
          <div role="group" aria-label="Estudio" className="mb-6 flex gap-2">
            {STUDIO.map(s => <button key={s.slug} type="button" aria-pressed={s.slug === tab} onClick={() => go(s.slug)} className="chip">{s.label}</button>)}
          </div>
        )}
        {tab === 'agenda' && <AgendaTab onOpen={setOpen} onNew={setCreating} />}
        {tab === 'clientas' && <ClientsTab onOpen={setOpen} onNew={setCreating} />}
        {tab === 'servicios' && <ServicesTab />}
        {tab === 'equipo' && <TeamTab />}
        {tab === 'horarios' && <ScheduleTab me={me} />}
      </main>

      <Presence>{open && <AppointmentDialog appointment={open} onNextVisit={() => { setCreating({ from: open }); setOpen(null); }} onClose={() => setOpen(null)} />}</Presence>
      <Presence>{creating && <NewAppointmentDialog me={me} start={creating} onClose={() => setCreating(null)} />}</Presence>
    </div>
  );
}
