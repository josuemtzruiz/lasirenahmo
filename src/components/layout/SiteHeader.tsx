'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarHeart, LogOut, User } from 'lucide-react';
import LoginForm from '@/components/account/LoginForm';
import Modal from '@/components/ui/Modal';
import Presence from '@/components/ui/Presence';
import { useUser } from '@/hooks/useUser';
import { supabase } from '@/lib/supabase';
import ThemeToggle from './ThemeToggle';

const LINKS = [
  { href: '/#reservar', label: 'Servicios' },
  { href: '/#equipo', label: 'Equipo' },
  { href: '/#ubicacion', label: 'Ubicación' },
];

export default function SiteHeader({ showLogout }: { showLogout?: boolean }) {
  const router = useRouter();
  const user = useUser();
  const [askLogin, setAskLogin] = useState(false);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md">
      <a href="#contenido" className="btn-primary absolute left-2 top-2 z-50 -translate-y-24 focus:translate-y-0">Saltar al contenido</a>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2.5 font-heading text-2xl font-bold">
          <Image src="/web-app-manifest-192x192.png" alt="" width={40} height={40} className="rounded-full" priority /> La Sirena
        </Link>
        <nav aria-label="Principal" className="hidden gap-1 md:flex">
          {LINKS.map(l => <Link key={l.href} href={l.href} className="rounded-xl px-3 py-2.5 font-bold hover:bg-blush">{l.label}</Link>)}
        </nav>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {showLogout ? (
            <button type="button" onClick={logout} className="btn-quiet"><LogOut size={18} /> Salir</button>
          ) : user ? (
            <Link href="/perfil" className="btn-quiet"><CalendarHeart size={18} /> Mis citas</Link>
          ) : (
            <button type="button" onClick={() => setAskLogin(true)} className="btn-quiet"><User size={18} /> Entrar</button>
          )}
        </div>
      </div>
      <Presence>{askLogin && !user && (
        <Modal title="Tu cuenta" onClose={() => setAskLogin(false)}><LoginForm next="/perfil" onDone={() => router.push('/perfil')} /></Modal>
      )}</Presence>
    </header>
  );
}
