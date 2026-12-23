'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { playfair } from '@/lib/fonts';
import { formatPhone } from '@/lib/phone';
import { useBooking } from '../BookingContext';
import BackButton from './BackButton';

const schema = z.object({
    phone: z.string().regex(/^\d{10}$/, 'Escribe tu teléfono a 10 dígitos.'),
    notes: z.string().max(500, 'Máximo 500 caracteres.'),
});
type FormData = z.infer<typeof schema>;

export default function BookingSummary() {
    const { user, notes, update, goTo, book } = useBooking();
    const [saving, setSaving] = useState(false);

    // Si cierra sesión en este paso, se le vuelve a pedir entrar.
    useEffect(() => {
        if (!user) goTo('login');
    }, [user, goTo]);

    const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
        resolver: zodResolver(schema),
        defaultValues: { phone: String(user?.user_metadata?.phone ?? '').replace(/\D/g, '').slice(-10), notes },
    });

    const onSubmit = async (data: FormData) => {
        setSaving(true);
        update({ notes: data.notes });
        const ok = await book(data.phone, data.notes);
        setSaving(false);
        if (ok) goTo('done');
    };

    return (
        <div className="mx-auto max-w-lg">
            <h2 className={`${playfair.className} mb-6 text-center text-4xl`}>Confirma tu cita</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 rounded-3xl border border-border bg-card p-6" noValidate>
                <div>
                    <label htmlFor="booking-phone" className="mb-1.5 block text-sm font-bold">Teléfono</label>
                    <input
                        id="booking-phone" type="tel" inputMode="numeric" autoComplete="tel-national"
                        value={formatPhone(watch('phone'))}
                        onChange={e => setValue('phone', e.target.value.replace(/\D/g, '').slice(0, 10), { shouldValidate: !!errors.phone })}
                        aria-invalid={!!errors.phone} aria-describedby="booking-phone-help"
                        className="field"
                    />
                    <p id="booking-phone-help" className={errors.phone ? 'mt-1 text-sm text-red-600' : 'mt-1 text-sm text-muted-foreground'}>
                        {errors.phone?.message ?? 'Solo lo usamos para recordarte tu cita.'}
                    </p>
                </div>
                <div>
                    <label htmlFor="booking-notes" className="mb-1.5 block text-sm font-bold">¿Algo que debamos saber? <span className="font-normal text-muted-foreground">(opcional)</span></label>
                    <textarea id="booking-notes" rows={3} {...register('notes')} className="field resize-none" placeholder="Ej. tengo ojos sensibles" />
                    {errors.notes && <p className="mt-1 text-sm text-red-600">{errors.notes.message}</p>}
                </div>
                <p className="rounded-xl bg-primary/5 p-3 text-sm">
                    Pagas en el estudio. Puedes cambiar o cancelar en línea hasta <strong>24 horas antes</strong>.
                </p>
                <button type="submit" disabled={saving} className="siren-button flex w-full items-center justify-center gap-2 disabled:opacity-60">
                    {saving ? <><Loader2 className="animate-spin" size={18} /> Guardando…</> : 'Reservar mi cita'}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                    Al reservar aceptas los <Link href="/terms" target="_blank" className="font-bold text-primary underline">Términos</Link> y
                    el <Link href="/privacy" target="_blank" className="font-bold text-primary underline">Aviso de Privacidad</Link>.
                </p>
            </form>
            <BackButton onClick={() => goTo('date')}>Fecha y hora</BackButton>
        </div>
    );
}
