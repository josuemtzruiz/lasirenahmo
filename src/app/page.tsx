import BookingFlow from '@/components/booking/BookingFlow';
import Faq from '@/components/home/Faq';
import Hero from '@/components/home/Hero';
import Location from '@/components/home/Location';
import Reviews from '@/components/home/Reviews';
import Team from '@/components/home/Team';
import SiteFooter from '@/components/layout/SiteFooter';
import SiteHeader from '@/components/layout/SiteHeader';
import { getHomeData } from '@/lib/home-data';
import { SITE } from '@/lib/site';

// Se genera en el servidor y se refresca cada minuto: carga rápido y Google ve los servicios.
export const revalidate = 60;

export default async function HomePage() {
  const { categories, services, team, reviews } = await getHomeData();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    name: SITE.name,
    url: SITE.url,
    image: `${SITE.url}/web-app-manifest-512x512.png`,
    sameAs: [SITE.instagram],
    address: {
      '@type': 'PostalAddress', streetAddress: SITE.address.street, postalCode: SITE.address.postalCode,
      addressLocality: SITE.address.city, addressRegion: SITE.address.region, addressCountry: 'MX',
    },
    makesOffer: services.map(s => ({ '@type': 'Offer', price: s.price, priceCurrency: 'MXN', itemOffered: { '@type': 'Service', name: s.name } })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader />
      <main id="contenido">
        <Hero categories={categories.filter(c => services.some(s => s.category_id === c.id)).map(c => c.name)} />
        <section id="reservar" aria-label="Reservar" className="section min-h-[80svh] pt-8 md:pt-16">
          <BookingFlow categories={categories} services={services} team={team} />
        </section>
        <Team team={team} />
        <Reviews reviews={reviews} />
        <Faq />
        <Location />
      </main>
      <SiteFooter />
    </>
  );
}
