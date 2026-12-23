import { STATUS } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { AppointmentStatus } from '@/types';

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={cn('inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold', STATUS[status].className)}>
      {STATUS[status].label}
    </span>
  );
}
