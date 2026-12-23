import type { ReactNode } from 'react';
import { serviceNames } from '@/lib/booking';
import { formatDayShort, formatTime } from '@/lib/dates';
import { STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { Appointment } from '@/types';

/** Una cita. `children` son sus botones rápidos. */
export default function AppointmentRow({ appointment: a, showDate, staffName, onOpen, children }: {
  appointment: Appointment; showDate?: boolean; staffName?: string | null; onOpen: () => void; children?: ReactNode;
}) {
  const [time, period] = formatTime(a.starts_at).split(' ');
  return (
    <li className="flex items-center gap-2 rounded-3xl bg-card pr-3">
      <button type="button" onClick={onOpen} className="flex min-h-20 min-w-0 flex-1 items-center gap-4 rounded-3xl py-3 pl-5 text-left">
        <span className="w-16 shrink-0 font-heading text-2xl font-bold leading-none">{time}<span className="block font-body text-sm font-normal">{showDate ? formatDayShort(a.starts_at) : period}</span></span>
        <span className="min-w-0">
          <span className="block truncate text-lg font-bold">{a.customer_name}</span>
          <span className="block truncate text-muted-foreground">{serviceNames(a)}{staffName && ` · ${staffName}`}</span>
          <span className={cn('mt-1 inline-block rounded-full px-2.5 py-0.5 text-sm font-bold', STATUS[a.status].className)}>{STATUS[a.status].label}</span>
        </span>
      </button>
      {children}
    </li>
  );
}
