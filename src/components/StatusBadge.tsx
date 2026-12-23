import { cn } from '@/lib/utils';
import { STATUS } from '@/lib/status';
import type { Appointment } from '@/types';

export default function StatusBadge({ status, className }: { status: Appointment['status']; className?: string }) {
    const { label, className: tone } = STATUS[status];
    return <span className={cn('inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold', tone, className)}>{label}</span>;
}
