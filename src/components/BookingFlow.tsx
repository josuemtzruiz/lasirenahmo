'use client';

import { Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDay, formatDuration, formatPrice, formatTime } from '@/lib/dates';
import type { Service, TeamMember } from '@/types';
import { BookingProvider, useBooking, type Step } from './booking/BookingContext';
import ServiceSelection from './booking/steps/ServiceSelection';
import StaffSelection from './booking/steps/StaffSelection';
import DateSelection from './booking/steps/DateSelection';
import BookingSummary from './booking/steps/BookingSummary';
import BookingDone from './booking/steps/BookingDone';
import LoginModal from './auth/LoginModal';

function BookingFlowContent() {
    const { step, team, service, staff, date, time, goTo, user } = useBooking();

    const steps: { id: Step; label: string }[] = [
        { id: 'service', label: 'Servicio' },
        ...(team.length > 1 ? [{ id: 'staff' as const, label: 'Profesional' }] : []),
        { id: 'date', label: 'Fecha' },
        { id: 'summary', label: 'Confirmar' },
    ];
    // Entrar a la cuenta es parte de "Confirmar": con la sesión lista se pasa directo al resumen.
    const current: Step = step === 'login' ? 'summary' : step;
    const index = steps.findIndex(s => s.id === current);

    return (
        <div className="mx-auto w-full max-w-4xl px-4 py-10">
            {step !== 'done' && (
                <ol className="mb-8 flex justify-center gap-3 sm:gap-6" aria-label="Pasos de la reserva">
                    {steps.map((s, i) => (
                        <li key={s.id} aria-current={i === index ? 'step' : undefined}
                            className={cn('flex items-center gap-2 text-sm', i === index ? 'font-bold text-primary' : 'text-muted-foreground')}>
                            <span className={cn('flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold',
                                i <= index ? 'bg-primary text-white' : 'border border-border bg-card')}>{i + 1}</span>
                            <span className={cn(i !== index && 'hidden sm:inline')}>{s.label}</span>
                        </li>
                    ))}
                </ol>
            )}

            {service && step !== 'service' && step !== 'done' && (
                <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-primary/20 bg-card px-5 py-3">
                    <p className="text-sm">
                        <strong>{service.name}</strong> · {formatDuration(service.duration_minutes)} · {formatPrice(service.price)}
                        {staff && step !== 'staff' && <span className="text-muted-foreground"> · con {staff.full_name}</span>}
                        {current === 'summary' && date && time && (
                            <span className="block font-bold text-primary first-letter:uppercase">{formatDay(date)}, {formatTime(time)}</span>
                        )}
                    </p>
                    <button type="button" onClick={() => goTo('service')} className="flex shrink-0 items-center gap-1.5 p-2 text-sm font-bold text-primary">
                        <Pencil size={14} /> Cambiar
                    </button>
                </div>
            )}

            <div className="min-h-[360px]">
                {step === 'service' && <ServiceSelection />}
                {step === 'staff' && <StaffSelection />}
                {(step === 'date' || (step === 'login' && !user)) && <DateSelection />}
                {(step === 'summary' || (step === 'login' && user)) && <BookingSummary />}
                {step === 'done' && <BookingDone />}
            </div>

            <LoginModal
                isOpen={step === 'login' && !user}
                onClose={() => goTo('date')}
                subtitle="Entra o crea tu cuenta para guardar tu cita. Tu horario elegido sigue aquí."
            />
        </div>
    );
}

export default function BookingFlow({ services, team }: { services: Service[]; team: TeamMember[] }) {
    return (
        <BookingProvider services={services} team={team}>
            <BookingFlowContent />
        </BookingProvider>
    );
}
