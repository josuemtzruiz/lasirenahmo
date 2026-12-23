import { Outfit, Playfair_Display } from 'next/font/google';

export const outfit = Outfit({ variable: '--font-body', subsets: ['latin'] });
export const playfair = Playfair_Display({ variable: '--font-heading', subsets: ['latin'], weight: ['400', '700'] });
