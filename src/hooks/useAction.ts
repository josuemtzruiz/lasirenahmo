'use client';

import { useState } from 'react';
import { errorMessage } from '@/lib/errors';

/** Ejecuta algo asíncrono y lleva la cuenta de "guardando" y del error a mostrar. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}
