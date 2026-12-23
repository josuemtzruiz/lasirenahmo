import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">Esta página no existe</h1>
      <Link href="/" className="btn-primary">Ir al inicio</Link>
    </main>
  );
}
