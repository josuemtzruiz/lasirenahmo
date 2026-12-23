/** Datos del estudio en un solo lugar. */
export const SITE = {
  name: 'La Sirena',
  url: 'https://www.lasirenahmo.com',
  description: 'Extensiones de pestañas en Hermosillo, Sonora. Reserva tu cita en línea en La Sirena Beauty Studio.',
  instagram: 'https://www.instagram.com/lasirenahermosillo/',
  timeZone: 'America/Hermosillo',
  address: {
    street: 'C. Juan de Dios Bojórquez 128b',
    neighborhood: 'Sonacer',
    postalCode: '83174',
    city: 'Hermosillo',
    region: 'Sonora',
  },
} as const;

export const FULL_ADDRESS = `${SITE.address.street}, ${SITE.address.neighborhood}, ${SITE.address.postalCode} ${SITE.address.city}, ${SITE.address.region}`;
export const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`La Sirena, ${FULL_ADDRESS}`)}`;
