import type { Metadata, Viewport } from 'next';
import Providers from '@/components/layout/Providers';
import { outfit, playfair } from '@/lib/fonts';
import { SITE } from '@/lib/site';
import './globals.css';

// Sin maximumScale: quien necesita hacer zoom debe poder hacerlo.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fff9fa' },
    { media: '(prefers-color-scheme: dark)', color: '#1b1117' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: 'La Sirena | Pestañas y belleza en Hermosillo', template: '%s | La Sirena' },
  description: SITE.description,
  openGraph: { type: 'website', locale: 'es_MX', siteName: SITE.name, images: ['/web-app-manifest-512x512.png'] },
  appleWebApp: { capable: true, title: SITE.name },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" suppressHydrationWarning data-scroll-behavior="smooth" className={`${outfit.variable} ${playfair.variable}`}>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
