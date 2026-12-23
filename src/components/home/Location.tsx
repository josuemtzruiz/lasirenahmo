import { MapPin } from 'lucide-react';
import { DIRECTIONS_URL, SITE } from '@/lib/site';

const MAP_URL = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1743.0824296146386!2d-111.01188260160522!3d29.100813899999988!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x86ce81e87a0fcc95%3A0x1a261340df03f79f!2sLA%20SIRENA%20%7C%20Lash%20Studio%20%26%20Academy!5e0!3m2!1ses-419!2sus!4v1776190435370!5m2!1ses-419!2sus';

export default function Location() {
  const { street, neighborhood, postalCode, city, region } = SITE.address;
  return (
    <section id="ubicacion" className="section">
      <h2 className="section-title">Cómo llegar</h2>
      <div className="card grid overflow-hidden md:grid-cols-2">
        <div className="flex flex-col items-start justify-center gap-5 p-8">
          <address className="text-lg not-italic"><strong>{street}</strong><br />{neighborhood}, {postalCode}<br />{city}, {region}</address>
          <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className="btn-primary"><MapPin size={18} /> Abrir en Google Maps</a>
        </div>
        <iframe src={MAP_URL} title="Mapa de La Sirena en Hermosillo" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-72 w-full border-0 md:h-full" />
      </div>
    </section>
  );
}
