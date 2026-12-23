import Link from 'next/link';
import { SITE } from '@/lib/site';

export default function SiteFooter() {
  return (
    <footer className="border-t px-4 py-10 text-center text-sm">
      <nav aria-label="Legal" className="mb-4 flex flex-wrap justify-center gap-x-6">
        <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="link py-2.5">Instagram</a>
        <Link href="/privacy" className="link py-2.5">Aviso de privacidad</Link>
        <Link href="/terms" className="link py-2.5">Términos del servicio</Link>
      </nav>
      <p className="text-muted-foreground">© {new Date().getFullYear()} {SITE.name}. Este sitio solo usa las cookies necesarias para tu sesión.</p>
    </footer>
  );
}
