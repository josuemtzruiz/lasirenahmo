import { ArrowDown, Instagram } from 'lucide-react';
import portada from '@/assets/portada.jpg';
import { SITE } from '@/lib/site';
import type { Service } from '@/types';
import HeroPhotos from './HeroPhotos';

/** Portada con la primera foto de cada servicio: cambiarla en el panel cambia la portada. */
export default function Hero({ categories, services }: { categories: string[]; services: Service[] }) {
  const covers = services.filter(s => s.service_images[0]?.url).slice(0, 5).map(s => ({ src: s.service_images[0].url, alt: `Trabajo del estudio: ${s.name}` }));
  return (
    <section className="relative isolate flex min-h-[calc(100svh-4.25rem)] items-end overflow-hidden md:items-center">
      <div className="absolute inset-x-0 top-0 aspect-[4/5] max-h-[72%] w-full md:inset-y-0 md:left-auto md:aspect-auto md:max-h-none md:w-[52%]">
        <HeroPhotos photos={covers.length > 0 ? covers : [{ src: portada, alt: 'Ojo con extensiones de pestañas' }]} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background to-transparent to-35% md:bg-gradient-to-r md:to-30%" />
      </div>
      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 *:pointer-events-auto md:pb-0">
        <h1 className="text-[clamp(4.75rem,23vw,8rem)] leading-[0.78] md:max-w-[50%] md:text-[clamp(6rem,13vw,11rem)]">La Sirena</h1>
        <p className="mb-7 mt-6 text-lg font-bold md:text-2xl">{categories.join(' · ')}<br />Hermosillo, Sonora</p>
        <div className="flex items-center gap-3">
          <a href="#reservar" className="btn-primary min-h-16 flex-1 text-xl sm:flex-none sm:px-14">Reservar <ArrowDown size={22} /></a>
          <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram de La Sirena" className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-foreground text-background"><Instagram size={26} /></a>
        </div>
      </div>
    </section>
  );
}
