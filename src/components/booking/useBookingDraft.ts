'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Service, TeamMember } from '@/types';

export type Step = 'services' | 'staff' | 'date' | 'confirm' | 'done';

export interface Draft {
  step: Step;
  serviceIds: string[];
  staffId: string | null;
  date: string | null;
  time: string | null;
}

const EMPTY: Draft = { step: 'services', serviceIds: [], staffId: null, date: null, time: null };
const KEY = 'la-sirena-reserva';
const MAX_AGE = 2 * 60 * 60 * 1000;

/** Reserva a medias. Sobrevive a salir a Google o al correo a confirmar la cuenta (máximo 2 horas). */
export function useBookingDraft(services: Service[], team: TeamMember[]) {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    try {
      const { savedAt, ...saved }: Draft & { savedAt: number } = JSON.parse(localStorage.getItem(KEY)!);
      const stillExists = saved.serviceIds.every(id => services.some(s => s.id === id)) && (!saved.staffId || team.some(t => t.id === saved.staffId));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage solo existe en el navegador
      if (stillExists && saved.step !== 'done' && Date.now() - savedAt < MAX_AGE) setDraft(saved);
    } catch { /* no había nada guardado */ }
    setRestored(true);
  }, [services, team]);

  useEffect(() => {
    if (restored) localStorage.setItem(KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  }, [draft, restored]);

  // El gesto "atrás" del celular regresa un paso en lugar de salir de la página.
  useEffect(() => {
    const onBack = (e: PopStateEvent) => setDraft(d => (d.step === 'done' ? EMPTY : { ...d, step: e.state?.bookingStep ?? 'services' }));
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  const update = useCallback((patch: Partial<Draft>) => {
    if (patch.step) {
      window.history.pushState({ bookingStep: patch.step }, '');
      document.getElementById('reservar')?.scrollIntoView();
    }
    setDraft(d => ({ ...d, ...patch }));
  }, []);

  return { draft, update, reset: () => update(EMPTY) };
}
