'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import type { Service, TeamMember } from '@/types';
import type { User } from '@supabase/supabase-js';

export type Step = 'service' | 'staff' | 'date' | 'login' | 'summary' | 'done';

interface BookingState {
    step: Step;
    service: Service | null;
    staff: TeamMember | null;
    date: string | null;
    time: string | null;
    notes: string;
}

const EMPTY: BookingState = { step: 'service', service: null, staff: null, date: null, time: null, notes: '' };
const STORAGE_KEY = 'la-sirena-booking-v2';
const MAX_AGE = 1000 * 60 * 60 * 2;

interface BookingContextType extends BookingState {
    services: Service[];
    /** Quienes atienden citas. Con una sola, no se pregunta con quién. */
    team: TeamMember[];
    user: User | null;
    update: (patch: Partial<BookingState>) => void;
    goTo: (step: Step) => void;
    book: (phone: string, notes: string) => Promise<boolean>;
    reset: () => void;
}

const BookingContext = createContext<BookingContextType | null>(null);

export function BookingProvider({ children, services, team }: { children: ReactNode; services: Service[]; team: TeamMember[] }) {
    const queryClient = useQueryClient();
    const [state, setState] = useState<BookingState>(EMPTY);
    const [ready, setReady] = useState(false);
    const [user, setUser] = useState<User | null>(null);

    // Retoma la reserva al volver de iniciar sesión con Google (misma pestaña, máximo 2 horas).
    useEffect(() => {
        let saved: (BookingState & { at: number }) | null = null;
        try { saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null'); } catch { /* se ignora */ }
        const service = saved && services.find(s => s.id === saved.service?.id);
        const staff = saved && team.find(t => t.id === saved.staff?.id);
        if (saved && service && staff && saved.step !== 'done' && Date.now() - saved.at < MAX_AGE) {
            const { at: _at, ...rest } = saved;
            // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage solo existe en el navegador
            setState({ ...rest, service, staff });
        }
        setReady(true);
    }, [services, team]);

    useEffect(() => {
        if (ready) sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, at: Date.now() }));
    }, [state, ready]);

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
        return () => subscription.unsubscribe();
    }, []);

    // El gesto "atrás" del celular regresa un paso en lugar de salir de la página.
    useEffect(() => {
        const onPop = (e: PopStateEvent) => {
            const step = (e.state as { bookingStep?: Step } | null)?.bookingStep;
            setState(prev => (prev.step === 'done' ? EMPTY : { ...prev, step: step ?? 'service' }));
        };
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);

    const update = useCallback((patch: Partial<BookingState>) => setState(prev => ({ ...prev, ...patch })), []);

    const goTo = useCallback((step: Step) => {
        window.history.pushState({ ...window.history.state, bookingStep: step }, '');
        setState(prev => ({ ...prev, step }));
        requestAnimationFrame(() => document.getElementById('reservar')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }, []);

    const book = async (phone: string, notes: string) => {
        const { service, staff, date, time } = state;
        if (!service || !staff || !date || !time) return false;
        const { error } = await supabase.rpc('book_appointment', {
            p_service_id: service.id, p_staff_id: staff.id, p_date: date, p_time: time, p_phone: phone, p_notes: notes || null,
        });
        queryClient.invalidateQueries({ queryKey: ['slots'] });
        if (!error) return true;

        // P0001 son mensajes nuestros, ya escritos para la clienta.
        const ours = error.code === 'P0001';
        toast.error(ours ? error.message : 'No pudimos guardar tu cita. Intenta de nuevo.');
        if (ours && error.message.includes('horario')) {
            update({ time: null });
            goTo('date');
        }
        return false;
    };

    const reset = useCallback(() => {
        sessionStorage.removeItem(STORAGE_KEY);
        setState(EMPTY);
    }, []);

    return (
        <BookingContext.Provider value={{ ...state, services, team, user, update, goTo, book, reset }}>
            {children}
        </BookingContext.Provider>
    );
}

export function useBooking() {
    const context = useContext(BookingContext);
    if (!context) throw new Error('useBooking debe usarse dentro de BookingProvider');
    return context;
}
