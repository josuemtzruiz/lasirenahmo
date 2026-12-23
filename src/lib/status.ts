import type { Appointment } from '@/types';

export const STATUS: Record<Appointment['status'], { label: string; className: string }> = {
  pending: { label: 'Pendiente', className: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  confirmed: { label: 'Confirmada', className: 'bg-green-500/15 text-green-700 dark:text-green-300' },
  completed: { label: 'Realizada', className: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' },
  cancelled: { label: 'Cancelada', className: 'bg-red-500/15 text-red-700 dark:text-red-300' },
  no_show: { label: 'No asistió', className: 'bg-slate-500/15 text-slate-700 dark:text-slate-300' },
};

export const isOpen = (status: Appointment['status']) => status === 'pending' || status === 'confirmed';
