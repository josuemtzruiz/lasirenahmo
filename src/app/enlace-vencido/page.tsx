import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/layout/SiteHeader';

export const metadata: Metadata = { title: 'Enlace vencido', robots: { index: false } };

export default function ExpiredLinkPage() {
  return (
    <>
      <SiteHeader />
      <main id="contenido" className="mx-auto max-w-md space-y-4 px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">No pudimos abrir ese enlace</h1>
        <p>Puede que ya lo hayas usado, que haya vencido o que lo abrieras en otro dispositivo.</p>
        <p>Si estabas confirmando tu cuenta, prueba entrar con tu correo y contraseña. Si querías cambiar tu contraseña, pide un enlace nuevo desde “Olvidé mi contraseña”.</p>
        <Link href="/" className="btn-primary">Ir al inicio</Link>
      </main>
    </>
  );
}
