import type { AppointmentStatus } from '@/types';

export const STATUS: Record<AppointmentStatus, { label: string; className: string }> = {
  pending: { label: 'Por confirmar', className: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' },
  confirmed: { label: 'Confirmada', className: 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200' },
  completed: { label: 'Realizada', className: 'bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200' },
  cancelled: { label: 'Cancelada', className: 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200' },
  no_show: { label: 'No asistió', className: 'bg-stone-200 text-stone-900 dark:bg-stone-800 dark:text-stone-200' },
};

export const isOpen = (status: AppointmentStatus) => status === 'pending' || status === 'confirmed';
