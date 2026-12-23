import { Navigation } from 'lucide-react';
import { DIRECTIONS_URL, SITE } from '@/lib/site';

const MAP_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1743.0824296146386!2d-111.01188260160522!3d29.100813899999988!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x86ce81e87a0fcc95%3A0x1a261340df03f79f!2sLA%20SIRENA%20%7C%20Lash%20Studio%20%26%20Academy!5e0!3m2!1ses-419!2sus!4v1776190435370!5m2!1ses-419!2sus';

export default function Location() {
  const { street, neighborhood, city } = SITE.address;
  return (
    <section id="ubicacion" aria-label="Ubicación" className="relative">
      <iframe src={MAP_URL} title="Mapa de La Sirena en Hermosillo" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
        className="h-[34rem] w-full border-0 dark:[filter:invert(0.92)_hue-rotate(180deg)]" />
      <div className="absolute inset-x-4 bottom-4 flex flex-col gap-5 rounded-3xl bg-primary p-6 text-on-primary sm:right-auto sm:max-w-md sm:p-8 md:bottom-10 md:left-10">
        <address className="font-heading text-3xl font-bold not-italic leading-tight">{street}<span className="mt-1 block font-body text-lg">{neighborhood}, {city}</span></address>
        <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn bg-on-primary text-lg text-primary"><Navigation size={20} /> Cómo llegar</a>
      </div>
    </section>
  );
}
