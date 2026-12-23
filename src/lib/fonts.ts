import { Bodoni_Moda, Outfit } from 'next/font/google';

export const outfit = Outfit({ variable: '--font-body', subsets: ['latin'] });
// Trazos finos y gruesos, como pestañas.
export const bodoni = Bodoni_Moda({ variable: '--font-heading', subsets: ['latin'], weight: ['700', '800'] });
