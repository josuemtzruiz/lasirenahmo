import { Instagram } from 'lucide-react';
import { SITE } from '@/lib/site';

export default function Hero() {
  return (
    <section className="bg-gradient-to-b from-blush to-background px-4 py-20 text-center md:py-28">
      <h1 className="text-5xl font-bold md:text-7xl">La <span className="italic text-primary">Sirena</span></h1>
      <p className="mx-auto mb-8 mt-4 max-w-md text-lg md:text-xl">Pestañas y belleza en Hermosillo. Elige tu servicio y aparta tu lugar en línea.</p>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <a href="#reservar" className="btn-primary px-10 text-lg">Reservar cita</a>
        <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="btn-outline"><Instagram size={20} /> Ver trabajos</a>
      </div>
    </section>
  );
}
