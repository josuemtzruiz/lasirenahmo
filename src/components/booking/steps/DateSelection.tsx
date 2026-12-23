'use client';

import { playfair } from '@/lib/fonts';
import { useBooking } from '../BookingContext';
import SlotPicker from '../SlotPicker';
import BackButton from './BackButton';

export default function DateSelection() {
    const { service, staff, team, date, time, user, update, goTo } = useBooking();
    if (!service || !staff) return null;

    return (
        <div>
            <h2 className={`${playfair.className} mb-6 text-center text-4xl`}>¿Cuándo te esperamos?</h2>
            <SlotPicker
                staffId={staff.id}
                serviceId={service.id}
                date={date}
                time={time}
                onChange={(d, t) => {
                    update({ date: d, time: t });
                    if (t) goTo(user ? 'summary' : 'login');
                }}
            />
            {team.length > 1
                ? <BackButton onClick={() => goTo('staff')}>Profesional</BackButton>
                : <BackButton onClick={() => goTo('service')}>Servicios</BackButton>}
        </div>
    );
}
