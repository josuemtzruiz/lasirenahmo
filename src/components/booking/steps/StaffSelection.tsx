'use client';

import Image from 'next/image';
import { User } from 'lucide-react';
import { playfair } from '@/lib/fonts';
import { useBooking } from '../BookingContext';
import BackButton from './BackButton';

export default function StaffSelection() {
    const { team, update, goTo } = useBooking();

    return (
        <div>
            <h2 className={`${playfair.className} mb-8 text-center text-4xl`}>¿Con quién?</h2>
            {team.length === 0 && <p className="py-10 text-center text-muted-foreground">Por ahora no hay agenda disponible. Vuelve pronto.</p>}
            <div className="grid gap-4 md:grid-cols-2">
                {team.map(member => (
                    <button
                        key={member.id}
                        type="button"
                        onClick={() => { update({ staff: member, date: null, time: null }); goTo('date'); }}
                        className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 text-left transition-colors hover:border-primary"
                    >
                        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-primary">
                            {member.avatar_url ? <Image src={member.avatar_url} alt="" fill sizes="64px" className="object-cover" /> : <User size={26} />}
                        </span>
                        <span>
                            <span className={`${playfair.className} block text-xl font-bold`}>{member.full_name || 'Lashista'}</span>
                            {member.specialty && <span className="text-sm text-muted-foreground">{member.specialty}</span>}
                        </span>
                    </button>
                ))}
            </div>
            <BackButton onClick={() => goTo('service')}>Servicios</BackButton>
        </div>
    );
}
