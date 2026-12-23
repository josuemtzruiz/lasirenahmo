import StatusBadge from '@/components/ui/StatusBadge';
import { serviceNames } from '@/lib/booking';
import { formatDayShort, formatDuration, formatTime } from '@/lib/dates';
import type { Appointment } from '@/types';

export default function AppointmentRow({ appointment: a, showDate, staffName, onOpen }: {
  appointment: Appointment; showDate?: boolean; staffName?: string | null; onOpen: () => void;
}) {
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 text-left hover:bg-blush">
        <span className="w-24 shrink-0 font-bold text-primary">{showDate && <span className="block text-sm text-foreground">{formatDayShort(a.starts_at)}</span>}{formatTime(a.starts_at)}</span>
        <span className="min-w-40 flex-1">
          <span className="block font-bold">{a.customer_name}</span>
          <span className="text-muted-foreground">{serviceNames(a)} · {formatDuration(a.duration_minutes)}{staffName && ` · ${staffName}`}</span>
        </span>
        <StatusBadge status={a.status} />
      </button>
    </li>
  );
}
