'use client';

import Image from 'next/image';
import { ArrowRight, Clock, Sparkles } from 'lucide-react';
import { playfair } from '@/lib/fonts';
import { formatDuration, formatPrice } from '@/lib/dates';
import type { Service } from '@/types';
import { SITE } from '@/lib/site';
import { useBooking } from '../BookingContext';

export default function ServiceSelection() {
    const { services, team, update, goTo } = useBooking();

    if (services.length === 0) {
        return (
            <div className="py-20 text-center">
                <Sparkles size={40} className="mx-auto mb-4 text-primary/50" />
                <h2 className={`${playfair.className} mb-2 text-3xl`}>Estamos actualizando el catálogo</h2>
                <p className="text-muted-foreground">
                    Mientras tanto, <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">escríbenos por Instagram</a>.
                </p>
            </div>
        );
    }

    const choose = (service: Service) => {
        const only = team.length === 1 ? team[0] : null;
        update({ service, staff: only, date: null, time: null });
        goTo(only ? 'date' : 'staff');
    };

    return (
        <div>
            <h2 className={`${playfair.className} mb-8 text-center text-4xl md:text-5xl`}>¿Qué te vas a hacer?</h2>
            <div className="grid gap-5 md:grid-cols-2">
                {services.map(service => (
                    <button
                        key={service.id}
                        type="button"
                        onClick={() => choose(service)}
                        className="group flex flex-col overflow-hidden rounded-3xl border border-border bg-card text-left shadow-sm transition hover:border-primary/50 hover:shadow-lg"
                    >
                        <div className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-secondary">
                            {service.image_url ? (
                                <Image src={service.image_url} alt="" fill sizes="(max-width: 768px) 100vw, 420px"
                                    className="object-cover transition-transform duration-500 group-hover:scale-105" />
                            ) : (
                                <Sparkles size={40} className="text-primary/40" />
                            )}
                        </div>
                        <div className="flex flex-1 flex-col gap-2 p-5">
                            <div className="flex items-baseline justify-between gap-3">
                                <h3 className={`${playfair.className} text-2xl font-bold`}>{service.name}</h3>
                                <span className="text-xl font-bold text-primary">{formatPrice(service.price)}</span>
                            </div>
                            {service.description && <p className="text-sm text-muted-foreground">{service.description}</p>}
                            <div className="mt-auto flex items-center justify-between pt-3 text-sm">
                                <span className="flex items-center gap-1.5 text-muted-foreground"><Clock size={14} /> {formatDuration(service.duration_minutes)}</span>
                                <span className="flex items-center gap-1.5 font-bold text-primary">Elegir <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></span>
                            </div>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
