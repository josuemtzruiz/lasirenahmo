'use client';

import { useEffect } from 'react';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">Algo salió mal</h1>
      <p>Ya quedó registrado. Intenta de nuevo en un momento.</p>
      <button type="button" onClick={reset} className="btn-primary">Intentar de nuevo</button>
    </main>
  );
}
