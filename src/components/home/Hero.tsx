import Image from 'next/image';
import { ArrowDown, Instagram } from 'lucide-react';
import portada from '@/assets/portada.jpg';
import { SITE } from '@/lib/site';

export default function Hero({ categories }: { categories: string[] }) {
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4.25rem)] items-end overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[76%] overflow-hidden md:h-full">
        <Image src={portada} alt="Acercamiento a un ojo con extensiones de pestañas" fill priority placeholder="blur" sizes="100vw" className="animate-portada object-cover object-[50%_56%] md:object-[50%_68%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 via-25% to-transparent to-60% md:via-background/60 md:via-35% md:to-90%" />
      </div>
      <div className="mx-auto w-full max-w-6xl px-4 pb-10 md:pb-16">
        <h1 className="text-[clamp(4.75rem,23vw,13rem)] leading-[0.78]">La Sirena</h1>
        <p className="mb-7 mt-6 text-lg font-bold md:text-2xl">{categories.join(' · ')}<br />Hermosillo, Sonora</p>
        <div className="flex items-center gap-3">
          <a href="#reservar" className="btn-primary min-h-16 flex-1 text-xl sm:flex-none sm:px-14">Reservar <ArrowDown size={22} /></a>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram de La Sirena" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-foreground text-background"><Instagram size={26} /></a>
        </div>
      </div>
    </section>
  );
}
